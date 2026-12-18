// Fills the local test server with a test world for the end-to-end check (see README.md).
// Writes past the rules (POST /api/test/store), only for this setup step.
//
//   me (aaa_me, "Aziz")  has two partners, zzz_bek ("Bek") and zzz_cho ("Cho"), whose ids sort
//   after 120 filler users, so they are NOT in the app's first page of 100 users.
//   u_dil ("Dilnoza") is a free candidate with the same goal.

import { put, reset } from './store.mjs';

const today = new Date().toISOString().slice(0, 10);
const growth = {
  area: 'ielts', levelFrom: '5.5', levelTo: '7.0', timeSlot: 'morning', pace: 'medium',
  plannedWeekdays: [0, 1, 2, 3, 4, 5, 6], weeklyTargetMinutes: 420, trustSince: today,
};
const user = (uid, name, extra = {}) => ({
  uid, name, age: 22, location: 'Toshkent', bio: '', photoUrl: '', streak: 0, xp: 0, level: 1,
  availability: '60 daqiqa / kun', isPro: false, updatedAt: new Date().toISOString(), growth, trust: 100, ...extra,
});
const minutesAgo = (m) => new Date(Date.now() - m * 60_000).toISOString();

await reset();

await put('users/aaa_me', user('aaa_me', 'Aziz'));
for (let i = 0; i < 120; i++) {
  const id = `m${String(i).padStart(3, '0')}`;
  await put(`users/${id}`, user(id, `Filler ${i}`, { growth: { ...growth, area: 'sport' } }));
}
await put('users/zzz_bek', user('zzz_bek', 'Bek'));
await put('users/zzz_cho', user('zzz_cho', 'Cho'));
await put('users/u_dil', user('u_dil', 'Dilnoza'));

for (const [other, name] of [['zzz_bek', 'Bek'], ['zzz_cho', 'Cho']]) {
  const [x, y] = ['aaa_me', other].sort();
  await put(`connection_requests/req__${x}__${y}`, {
    id: `req__${x}__${y}`, fromUid: other, fromName: name, toUid: 'aaa_me', toName: 'Aziz',
    status: 'accepted', createdAt: minutesAgo(600), updatedAt: minutesAgo(600),
  });
}

async function say(room, id, authorId, authorName, text, ago) {
  const createdAt = minutesAgo(ago);
  await put(`chat_rooms/${room}/messages/${id}`, { id, authorId, authorName, text, createdAt, read: false, kind: 'text' });
  await put(`chat_rooms/${room}`, { roomId: room, lastMessage: text, lastAuthorId: authorId, updatedAt: createdAt });
}
await say('dm__aaa_me__zzz_bek', 'b1', 'zzz_bek', 'Bek', 'Salom Aziz, bugun 20 ta so‘z yodladim', 30);
await say('dm__aaa_me__zzz_cho', 'c1', 'zzz_cho', 'Cho', 'Ertaga ertalab mashq qilamizmi?', 5);

console.log('seeded: 124 users, 2 partnerships, 2 chats');
