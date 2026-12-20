import { sync, json } from "../../lib/state.js";
export async function onRequestGet({ request, env }) {
  if (!env.MINT || !env.RPC_URL) return json({ error: "not configured" }, 503); // page falls back to demo
  const cache = caches.default, key = new Request(new URL("/api/state", request.url).toString());
  const hit = await cache.match(key); if (hit) return hit;
  const s = await sync(env);
  const res = json({ now: Date.now(), holders: Object.entries(s.holders).map(([a, h]) => ({ a, f: h.f, c: h.c })), scar: s.scar, cracks: s.cracks, winner: s.winner },
    200, { "cache-control": "public, max-age=20" });
  await cache.put(key, res.clone());
  return res;
}
