import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence, connectAuthEmulator, EmailAuthProvider, indexedDBLocalPersistence,
  initializeAuth, linkWithCredential, onIdTokenChanged, reload, sendEmailVerification,
  sendPasswordResetEmail, signInAnonymously, signInWithEmailAndPassword, signOut
} from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, doc, getDocFromServer, getFirestore, limit, onSnapshot,
  orderBy, query, runTransaction, serverTimestamp, where
} from 'firebase/firestore';

const toMillis = value => value?.toMillis() || 0;
const row = snapshot => ({ ...snapshot.data({serverTimestamps: 'estimate'}), id: snapshot.id });

function validProfile(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const place = typeof input?.place === 'string' ? input.place.trim() : '';
  if (!name || name.length > 60 || !place || place.length > 48 ||
      !['Farmer','Buyer','Seller','Investor'].includes(input?.role)) {
    throw new Error('Enter a name, municipality, and market role.');
  }
  return {name, place, role:input.role};
}

function accountError(error) {
  switch (error?.code) {
    case 'auth/network-request-failed': case 'unavailable':
      return new Error('Check your connection and try again.');
    case 'auth/too-many-requests':
      return new Error('Too many requests. Wait a little before trying again.');
    case 'auth/invalid-email':
      return new Error('Enter a valid email address.');
    case 'auth/email-already-in-use': case 'auth/credential-already-in-use':
      return new Error('Registration could not be completed with these details. Try signing in or resetting your password.');
    case 'auth/invalid-credential': case 'auth/user-not-found': case 'auth/wrong-password': case 'auth/user-disabled':
      return new Error('Sign-in failed. Check your email and password.');
    case 'auth/weak-password': case 'auth/password-does-not-meet-requirements':
      return new Error('Choose a stronger password with at least 8 characters.');
    default:
      return new Error('The account request could not be completed. Please try again.');
  }
}

async function createSession(config, emulator, callbacks, reportReadError) {
  const app = initializeApp(config);
  const auth = initializeAuth(app, {persistence: [indexedDBLocalPersistence, browserLocalPersistence]});
  const db = getFirestore(app);
  if (emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true});
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  const memberUid = auth.currentUser.uid;
  const subscriptions = new Set();
  let active = true;
  let profile = null;
  const current = () => active && auth.currentUser?.uid === memberUid;
  const uid = () => current() ? memberUid : '';
  function user() {
    if (!current()) throw new Error('Your account changed. Reopen the market.');
    return auth.currentUser;
  }
  function account() {
    if (!current()) return null;
    const member = user();
    return {isAnonymous:member.isAnonymous, email:member.email || '', emailVerified:member.emailVerified, profile};
  }
  function changed() {
    if (!active) return;
    active = false;
    for (const stop of subscriptions) stop();
    subscriptions.clear();
    callbacks.onIdentityChange?.();
    callbacks.onThreads?.([]);
    callbacks.onListings?.([]);
    window.location.reload();
  }
  function observe(ref, next, fail, options = {}) {
    const stop = onSnapshot(ref, options, snapshot => {
      if (current()) next(snapshot);
    }, () => { if (current()) fail(); });
    subscriptions.add(stop);
    return () => { stop(); subscriptions.delete(stop); };
  }
  const profileRef = doc(db, 'farmbookProfiles', memberUid);
  let profileLoad;
  function loadProfile() {
    if (!profileLoad) {
      profileLoad = getDocFromServer(profileRef).then(initial => {
        user();
        profile = initial.data() || null;
        observe(profileRef, snapshot => {
          profile = snapshot.data() || null;
          callbacks.onAccount?.();
        }, reportReadError);
      }).catch(error => { profileLoad = undefined; throw error; });
    }
    return profileLoad;
  }
  subscriptions.add(onIdTokenChanged(auth, member => {
    if (member?.uid !== memberUid) { changed(); return; }
    if (!current()) return;
    callbacks.onAccount?.();
    if (!member.isAnonymous) loadProfile().catch(reportReadError);
  }));
  if (!user().isAnonymous) await loadProfile();
  const listings = collection(db, 'farmbookListings');
  const threads = collection(db, 'farmbookThreads');

  // Wait for a server-confirmed read before enabling shared writes.
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      stop();
      reject(new Error('Shared market connection timed out.'));
    }, 18000);
    const stop = observe(query(listings, orderBy('createdAt', 'desc'), limit(125)), snapshot => {
      callbacks.onListings?.(snapshot.docs.map(row));
      if (!snapshot.metadata.fromCache) { clearTimeout(timeout); resolve(); }
    }, () => { clearTimeout(timeout); stop(); reportReadError(); reject(new Error('Unable to read listings.')); }, {includeMetadataChanges:true});
  });
  observe(query(threads, where('members','array-contains',memberUid)), snapshot => {
    const list = snapshot.docs.map(thread => {
      const value = row(thread);
      return {...value, updatedAt: toMillis(value.updatedAt)};
    });
    callbacks.onThreads?.(list.sort((a,b) => b.updatedAt - a.updatedAt));
  }, reportReadError);

  async function createListing(item) {
    const ref = doc(listings, item.id);
    const fields = Object.fromEntries(['title','category','kind','price','unit','quantity','place','person','role','image','detail'].map(key => [key, item[key] ?? '']));
    return runTransaction(db, async tx => {
      const existing = await tx.get(ref);
      if (existing.exists()) {
        const previous = existing.data();
        if (previous.ownerUid !== uid() || Object.keys(fields).some(key => fields[key] !== previous[key]) ||
            item.retail?.shop !== previous.retail?.shop || item.retail?.pickup !== previous.retail?.pickup) {
          throw new Error('A different listing already uses this ID.');
        }
      } else {
        const data = {...fields, ownerUid:uid(), createdAt:serverTimestamp()};
        if (item.retail) data.retail = {shop:item.retail.shop, pickup:item.retail.pickup};
        tx.set(ref, data);
      }
      return ref.id;
    });
  }

  async function setAvailability(item, available) {
    const ref = doc(listings, item.id);
    await runTransaction(db, async tx => {
      const listing = await tx.get(ref);
      if (!listing.exists() || listing.data().ownerUid !== uid()) throw new Error('Only the author may change this listing.');
      if (Boolean(listing.data().closed) === !available) return;
      tx.update(ref, {closed: !available});
    });
  }

  async function openThread(item, buyerName) {
    if (!item.ownerUid || item.ownerUid === uid()) throw new Error('Choose another member’s listing.');
    const ref = doc(threads, item.id + '~' + uid());
    return runTransaction(db, async tx => {
      const existing = await tx.get(ref);
      if (existing.exists()) {
        const value = row(existing);
        return {...value, updatedAt: toMillis(value.updatedAt)};
      }
      const value = {listingId:item.id, title:item.title, ownerUid:item.ownerUid, ownerName:item.person,
        buyerUid:uid(), buyerName, members:[item.ownerUid, uid()]};
      tx.set(ref, {...value, updatedAt:serverTimestamp()});
      return {id:ref.id, ...value, updatedAt:Date.now()};
    });
  }
  function watchMessages(id, onMessages, onError) {
    const recent = query(collection(threads, id, 'messages'), orderBy('sentAt','desc'), limit(200));
    return observe(recent, snapshot => {
      const messages = snapshot.docs.map(message => {
        const value = row(message);
        return {id:value.id, senderUid:value.senderUid, text:value.text, time:toMillis(value.sentAt)};
      });
      onMessages(messages.reverse());
    }, () => onError?.(new Error('Unable to load this conversation.')));
  }
  async function sendMessage(id, text) {
    const cleaned = String(text).trim();
    if (!cleaned || cleaned.length > 1000) throw new Error('Enter a message of up to 1,000 characters.');
    const ref = doc(threads, id);
    const message = doc(collection(ref, 'messages'));
    await runTransaction(db, async tx => {
      const existing = await tx.get(message);
      if (existing.exists()) return;
      tx.set(message, {text:cleaned, senderUid:uid(), sentAt:serverTimestamp()});
      tx.update(ref, {updatedAt:serverTimestamp()});
    });
  }
  async function saveProfile(input) {
    const member = user();
    if (member.isAnonymous) throw new Error('Register to save a profile across devices.');
    const data = validProfile(input);
    try {
      await runTransaction(db, async tx => { user(); tx.set(profileRef, data); });
      await loadProfile();
      user();
      profile = data;
      callbacks.onAccount?.();
    } catch (error) { throw accountError(error); }
  }

  async function register(email, password, input) {
    const member = user();
    if (!member.isAnonymous) throw new Error('This session already has an account.');
    const data = validProfile(input);
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      throw new Error('Use 8 to 128 characters for your password.');
    }
    try {
      const credential = EmailAuthProvider.credential(email.trim(), password);
      await linkWithCredential(member, credential);
    } catch (error) { throw accountError(error); }
    // Linking is already committed. Report optional follow-up failures independently
    // so a network interruption never invites the user to create a second account.
    const [saved, sent] = await Promise.allSettled([saveProfile(data), sendVerification()]);
    callbacks.onAccount?.();
    return {profileSaved:saved.status === 'fulfilled', verificationSent:sent.status === 'fulfilled'};
  }
  async function signIn(email, password) {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!current()) changed();
    } catch (error) { throw accountError(error); }
  }
  async function logout() {
    try { await signOut(auth); changed(); }
    catch (error) { throw accountError(error); }
  }
  async function sendVerification() {
    const member = user();
    if (member.isAnonymous) throw new Error('Register before requesting a verification email.');
    if (member.emailVerified) return;
    try { await sendEmailVerification(member); }
    catch (error) { throw accountError(error); }
  }
  async function refreshVerification() {
    const member = user();
    try {
      await reload(member);
      await member.getIdToken(true);
      callbacks.onAccount?.();
      return user().emailVerified;
    } catch (error) { throw accountError(error); }
  }
  async function resetPassword(email) {
    try { await sendPasswordResetEmail(auth, email.trim()); }
    catch (error) {
      if (error.code !== 'auth/user-not-found' && error.code !== 'auth/user-disabled') throw accountError(error);
    }
  }
  return {
    uid, account, register, signIn, logout, sendVerification, refreshVerification, resetPassword, saveProfile,
    createListing, setAvailability, openThread, watchMessages, sendMessage
  };
}
window.createFarmbookSession = createSession;
