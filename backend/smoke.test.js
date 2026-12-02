import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, setDoc, updateDoc, getDoc, getDocs, query, collection, doc, serverTimestamp, where } from 'firebase/firestore';

test('two members can negotiate a shared listing and keep messages private', async t => {
  const clients = [];
  async function client(name, signIn=true) {
    const app = initializeApp({projectId:'demo-farmbook', apiKey:'demo-farmbook-emulator-key'}, name);
    clients.push(app);
    const auth = getAuth(app);
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings:true});
    const db = getFirestore(app);
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    if (signIn) await signInAnonymously(auth);
    return {db, uid:auth.currentUser?.uid};
  }
  t.after(async () => { await Promise.all(clients.map(deleteApp)); });
  const [owner,buyer,other,guest] = await Promise.all([client('owner'),client('buyer'),client('other'),client('guest',false)]);
  const id = 'post-' + crypto.randomUUID();
  const path = 'farmbookListings/' + id;
  const listing = {title:'Ube', category:'Crops', kind:'Selling', price:50, unit:'kg', quantity:'2 kg', place:'Bayambang', person:'Test grower', role:'Farmer', image:'', detail:'', ownerUid:owner.uid, createdAt:serverTimestamp()};
  await setDoc(doc(owner.db,path),listing);
  assert.equal((await getDoc(doc(buyer.db,path))).data().title, 'Ube');
  await assert.rejects(getDoc(doc(guest.db,path)), {code:'permission-denied'});
  await assert.rejects(setDoc(doc(other.db,path), {...listing,price:1}), {code:'permission-denied'});
  const threadId = id + '~' + buyer.uid, threadPath = 'farmbookThreads/' + threadId;
  assert.equal((await getDoc(doc(buyer.db,threadPath))).exists(),false);
  const thread = {listingId:id, title:'Ube', ownerUid:owner.uid, ownerName:'Test grower', buyerUid:buyer.uid, buyerName:'Test buyer', members:[owner.uid,buyer.uid], updatedAt:serverTimestamp()};
  await setDoc(doc(buyer.db,threadPath),thread);
  await updateDoc(doc(owner.db,path),{closed:true});
  await assert.rejects(updateDoc(doc(other.db,path),{closed:false}), {code:'permission-denied'});
  await assert.rejects(updateDoc(doc(owner.db,path),{price:1}), {code:'permission-denied'});
  const secondThread = {...thread, buyerUid:other.uid, buyerName:'Second buyer', members:[owner.uid,other.uid]};
  await assert.rejects(setDoc(doc(other.db,'farmbookThreads',id+'~'+other.uid),secondThread), {code:'permission-denied'});
  const messagePath = threadPath + '/messages/check';
  await setDoc(doc(buyer.db,messagePath),{senderUid:buyer.uid,text:'Pwede ba ang pickup?',sentAt:serverTimestamp()});
  assert.equal((await getDoc(doc(owner.db,messagePath))).data().text,'Pwede ba ang pickup?');
  await setDoc(doc(owner.db,threadPath,'messages','reply'),{senderUid:owner.uid,text:'Oo, bukas.',sentAt:serverTimestamp()});
  assert.equal((await getDocs(collection(buyer.db,threadPath,'messages'))).size,2);
  await updateDoc(doc(owner.db,path),{closed:false});
  assert.equal((await getDoc(doc(buyer.db,path))).data().closed,false);
  assert.equal((await getDocs(query(collection(owner.db,'farmbookThreads'),where('members','array-contains',owner.uid)))).size,1);
  await assert.rejects(getDoc(doc(other.db,messagePath)), {code:'permission-denied'});
  await assert.rejects(setDoc(doc(other.db,threadPath,'messages','third'),{senderUid:other.uid,text:'Hello',sentAt:serverTimestamp()}), {code:'permission-denied'});
});
