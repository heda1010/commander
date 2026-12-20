import { load, save, json } from "../../lib/state.js";
// Clears the engraved winner (for example if the name is abusive). Needs the ADMIN_KEY header.
export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_KEY || request.headers.get("x-admin-key") !== env.ADMIN_KEY) return json({ ok: false }, 401);
  const s = await load(env); s.winner = null; await save(env, s);
  await caches.default.delete(new Request(new URL("/api/state", request.url).toString()));
  return json({ ok: true });
}
