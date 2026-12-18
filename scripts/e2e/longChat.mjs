// Adds `count` old messages to a 1:1 chat on the local test server (see README.md).
import { put } from './store.mjs';

export async function seedLongChat(uidA, uidB, count) {
  const room = `dm__${[uidA, uidB].sort().join('__')}`;
  for (let i = 0; i < count; i++) {
    const id = `old${i}`;
    const message = {
      id,
      authorId: i % 2 ? uidA : uidB,
      text: `Eski xabar ${i}`,
      // All sent before the messages of seed.mjs.
      createdAt: new Date(Date.now() - (24 * 60 + count - i) * 60_000).toISOString(),
      kind: 'text',
    };
    await put(`chat_rooms/${room}/messages/${id}`, message);
  }
}
