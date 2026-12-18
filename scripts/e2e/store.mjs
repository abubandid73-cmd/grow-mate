// The local test server's data, past the rules: for setting up and checking the end-to-end scripts (see README.md).
// Needs the server started with ALLOW_TEST_SIGN_IN=1 (POST /api/test/store, server/auth.ts).
export const SERVER = process.env.SERVER_URL || 'http://127.0.0.1:4000';

async function call(body) {
  const res = await fetch(`${SERVER}/api/test/store`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${body.op} ${body.path || ''}: ${res.status} ${out.error || ''}`);
  return out;
}

/** Empties the whole store (also signs everyone out). */
export const reset = () => call({ op: 'reset' });
/** Writes a document; `merge` keeps the fields not given. */
export const put = (path, data, merge = false) => call({ op: 'set', path, data, merge });
/** A document's data (timestamps as {__ts: ms}), or null. */
export const get = async (path) => (await call({ op: 'get', path })).data;
export const del = (path) => call({ op: 'delete', path });
