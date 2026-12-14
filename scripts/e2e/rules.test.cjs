// Checks the chat room rules in firestore.rules against the local Firestore emulator.
// Usage: node rules.test.cjs <project dir>   (uses that project's own `firebase` package)
const path = require('node:path');
const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');

const projectDir = path.resolve(process.argv[2] || '.');
const req = createRequire(path.join(projectDir, 'package.json'));
const { initializeApp } = req('firebase/app');
const {
  getFirestore, connectFirestoreEmulator, doc, setDoc, getDoc, getDocs, updateDoc,
  collection, query, where, arrayRemove, terminate,
} = req('firebase/firestore');

const HOST = '127.0.0.1', PORT = 8080, PROJECT = 'demo-growmate';
const apps = [];
const db = (uid) => {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'x' }, `u-${uid}-${apps.length}`);
  const f = getFirestore(app);
  connectFirestoreEmulator(f, HOST, PORT, { mockUserToken: { sub: uid, user_id: uid } });
  apps.push(f);
  return f;
};

let passed = 0, failed = 0;
async function expectOk(name, fn) {
  try { await fn(); passed++; console.log('ok    ', name); }
  catch (e) { failed++; console.log('FAIL  ', name, '-> denied:', e.code || e.message); }
}
async function expectDenied(name, fn) {
  try { await fn(); failed++; console.log('FAIL  ', name, '-> was allowed'); }
  catch (e) {
    if (e.code === 'permission-denied') { passed++; console.log('ok    ', name); }
    else { failed++; console.log('FAIL  ', name, '-> unexpected error', e.code || e.message); }
  }
}

(async () => {
  const rules = readFileSync(path.join(projectDir, 'firestore.rules'), 'utf8');
  const put = await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}:securityRules`, {
    method: 'PUT',
    body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: rules }] } }),
  });
  if (!put.ok) throw new Error(`rules did not load: ${put.status} ${await put.text()}`);
  await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });

  const A = 'aaa', B = 'bbb', C = 'ccc', X = 'xxx';
  const a = db(A), b = db(B), c = db(C), x = db(X);
  const G = 'grp__test1';
  const now = new Date().toISOString();
  const group = {
    roomId: G, kind: 'group', name: 'Ingliz', ownerId: A, memberIds: [A, B, C],
    memberNames: { [A]: 'Aziz', [B]: 'Bek', [C]: 'Cho' }, createdAt: now, lastMessage: '', lastAuthorId: 'system', updatedAt: now,
  };
  const other = (id, extra) => ({ ...group, roomId: id, ...extra });
  const msg = (id, author) => ({ id, authorId: author, text: 'salom', createdAt: now });

  const state = { sections: { tasks: '[]' }, updatedAt: now };
  await expectOk('owner saves own data', () => setDoc(doc(a, 'users', A, 'private', 'state'), state));
  await expectOk('owner reads own data', () => getDoc(doc(a, 'users', A, 'private', 'state')));
  await expectDenied('nobody else reads it', () => getDoc(doc(b, 'users', A, 'private', 'state')));
  await expectDenied('nobody else writes it', () => setDoc(doc(b, 'users', A, 'private', 'state'), state));
  await expectDenied('no other document there', () => setDoc(doc(a, 'users', A, 'private', 'more'), state));
  await expectDenied('no extra fields in own data', () => setDoc(doc(a, 'users', A, 'private', 'state'), { ...state, x: 1 }));

  await expectOk('owner creates a group', () => setDoc(doc(a, 'chat_rooms', G), group));
  await expectDenied('cannot create a group owned by someone else', () => setDoc(doc(x, 'chat_rooms', 'grp__t2'), other('grp__t2', { ownerId: A, memberIds: [A, X] })));
  await expectDenied('owner must be a member', () => setDoc(doc(x, 'chat_rooms', 'grp__t3'), other('grp__t3', { ownerId: X, memberIds: [A, B] })));
  await expectDenied('at least 2 members', () => setDoc(doc(x, 'chat_rooms', 'grp__t4'), other('grp__t4', { ownerId: X, memberIds: [X] })));
  await expectDenied('no extra fields', () => setDoc(doc(x, 'chat_rooms', 'grp__t5'), other('grp__t5', { ownerId: X, memberIds: [X, A], admin: true })));

  await expectOk('member reads the room', () => getDoc(doc(b, 'chat_rooms', G)));
  await expectDenied('outsider cannot read the room', () => getDoc(doc(x, 'chat_rooms', G)));
  await expectOk('member lists own groups (the app query)', async () => {
    const snap = await getDocs(query(collection(b, 'chat_rooms'), where('memberIds', 'array-contains', B)));
    if (snap.size !== 1) throw new Error(`expected 1 group, got ${snap.size}`);
  });
  await expectDenied('cannot list other people\'s groups', () => getDocs(query(collection(x, 'chat_rooms'), where('memberIds', 'array-contains', A))));

  await expectOk('member writes a message', () => setDoc(doc(b, 'chat_rooms', G, 'messages', 'm1'), msg('m1', B)));
  await expectDenied('outsider cannot write a message', () => setDoc(doc(x, 'chat_rooms', G, 'messages', 'm2'), msg('m2', X)));
  await expectOk('member reads messages', () => getDocs(collection(c, 'chat_rooms', G, 'messages')));
  await expectDenied('outsider cannot read messages', () => getDocs(collection(x, 'chat_rooms', G, 'messages')));
  await expectOk('member updates last message (merge, as the app does)', () =>
    setDoc(doc(b, 'chat_rooms', G), { roomId: G, lastMessage: 'salom', lastAuthorId: B, updatedAt: now }, { merge: true }));
  await expectOk('member posts a leave notice', () =>
    setDoc(doc(c, 'chat_rooms', G, 'messages', 'sys-1'), { id: 'sys-1', authorId: 'system', isSystem: true, systemBy: C, text: 'Cho chiqdi', createdAt: now }));
  await expectOk('leave notice updates last message as system', () =>
    setDoc(doc(c, 'chat_rooms', G), { roomId: G, lastMessage: 'Cho chiqdi', lastAuthorId: 'system', updatedAt: now }, { merge: true }));
  await expectDenied('member cannot add members', () => updateDoc(doc(b, 'chat_rooms', G), { memberIds: [A, B, C, X] }));
  await expectDenied('member cannot rename', () => updateDoc(doc(b, 'chat_rooms', G), { name: 'hack' }));
  await expectDenied('cannot fake another author as last', () => setDoc(doc(b, 'chat_rooms', G), { lastAuthorId: C }, { merge: true }));

  await expectDenied('cannot remove someone else', () => updateDoc(doc(b, 'chat_rooms', G), { memberIds: arrayRemove(C) }));
  await expectOk('member leaves', () => updateDoc(doc(c, 'chat_rooms', G), { memberIds: arrayRemove(C) }));
  await expectDenied('after leaving, no access to messages', () => getDocs(collection(c, 'chat_rooms', G, 'messages')));

  const DM = `dm__${A}__${B}`;
  await expectOk('dm member writes', () => setDoc(doc(a, 'chat_rooms', DM, 'messages', 'd1'), msg('d1', A)));
  await expectOk('dm meta update (merge)', () => setDoc(doc(a, 'chat_rooms', DM), { roomId: DM, lastMessage: 'salom', lastAuthorId: A, updatedAt: now }, { merge: true }));
  await expectOk('dm meta readable by the other member (chat list)', () => getDoc(doc(b, 'chat_rooms', DM)));
  await expectOk('meta of a dm with no messages yet is readable', () => getDoc(doc(a, 'chat_rooms', `dm__${A}__${C}`)));
  await expectDenied('dm outsider cannot read messages', () => getDocs(collection(x, 'chat_rooms', DM, 'messages')));
  await expectDenied('dm outsider cannot read meta', () => getDoc(doc(x, 'chat_rooms', DM)));
  await expectOk('goal group still open to signed-in users', () => setDoc(doc(x, 'chat_rooms', 'post_group__p1', 'messages', 'g1'), msg('g1', X)));
  await expectOk('goal group meta update', () =>
    setDoc(doc(x, 'chat_rooms', 'post_group__p1'), { roomId: 'post_group__p1', lastMessage: 'hi', lastAuthorId: X, updatedAt: now }, { merge: true }));

  // Invite links.
  const invite = { uid: A, createdAt: now };
  await expectOk('own invite link', () => setDoc(doc(a, 'invites', 'ABCD2345'), invite));
  await expectOk('someone with the code looks it up', () => getDoc(doc(x, 'invites', 'ABCD2345')));
  await expectDenied('invite codes cannot be listed', () => getDocs(collection(x, 'invites')));
  await expectDenied('cannot take over a code', () => setDoc(doc(x, 'invites', 'ABCD2345'), { uid: X, createdAt: now }));
  await expectDenied('no invite in someone else\'s name', () => setDoc(doc(x, 'invites', 'ABCD2346'), invite));
  await expectDenied('malformed code', () => setDoc(doc(a, 'invites', 'abc'), invite));

  // Phones: what the app saves before 1.14 and since.
  const phone = { token: 'tok', platform: 'android', updatedAt: now };
  const reminder = { reminderOn: true, reminderTime: '20:00', tzOffset: 300, lang: 'uz' };
  const saveA = (extra) => () => setDoc(doc(a, 'users', A, 'devices', 'tok'), { ...phone, ...extra });
  await expectOk('phone saved by an old app version', saveA({}));
  await expectOk('phone saved with a reminder', saveA(reminder));
  await expectDenied('bad reminder time', saveA({ ...reminder, reminderTime: '25:00' }));
  await expectDenied('bad reminder language', saveA({ ...reminder, lang: 'xx' }));
  await expectDenied('unknown phone field', saveA({ ...reminder, admin: true }));
  await expectDenied('cannot set a reminder on someone else\'s phone', () =>
    setDoc(doc(b, 'users', A, 'devices', 'tok'), { ...phone, ...reminder }));

  await Promise.all(apps.map((f) => terminate(f)));
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
