// Adds `count` old messages to a 1:1 chat in the local emulator (see README.md).
const BASE = 'http://127.0.0.1:8080/v1/projects/growmate-246f5/databases/(default)/documents';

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
    const res = await fetch(`${BASE}/chat_rooms/${room}/messages/${id}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: Object.fromEntries(Object.entries(message).map(([k, v]) => [k, { stringValue: v }])) }),
    });
    if (!res.ok) throw new Error(`${id}: ${res.status} ${await res.text()}`);
  }
}
