import { initializeApp } from 'firebase/app';
import { initializeAuth, browserLocalPersistence, indexedDBLocalPersistence, connectAuthEmulator, signInAnonymously } from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, doc, getFirestore, limit, onSnapshot,
  orderBy, query, runTransaction, serverTimestamp, where
} from 'firebase/firestore';

const toMillis = value => value?.toMillis() || 0;
const row = snapshot => ({ ...snapshot.data({serverTimestamps: 'estimate'}), id: snapshot.id });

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
  const uid = () => auth.currentUser.uid;
  const listings = collection(db, 'farmbookListings');
  const threads = collection(db, 'farmbookThreads');

  // Wait for a server-confirmed read before enabling shared writes.
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      stop();
      reject(new Error('Shared market connection timed out.'));
    }, 18000);
    const stop = onSnapshot(query(listings, orderBy('createdAt', 'desc'), limit(125)), {includeMetadataChanges:true}, snapshot => {
      callbacks.onListings?.(snapshot.docs.map(row));
      if (!snapshot.metadata.fromCache) { clearTimeout(timeout); resolve(); }
    }, error => { clearTimeout(timeout); stop(); reportReadError(); reject(error); });
  });
  onSnapshot(query(threads, where('members','array-contains',uid())), snapshot => {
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
        if (previous.ownerUid !== uid() || Object.keys(fields).some(key => fields[key] !== previous[key])) {
          throw new Error('A different listing already uses this ID.');
        }
      } else {
        tx.set(ref, {...fields, ownerUid:uid(), createdAt:serverTimestamp()});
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
    return onSnapshot(recent, snapshot => {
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
  return {uid, createListing, setAvailability, openThread, watchMessages, sendMessage};
}
window.createFarmbookSession = createSession;
