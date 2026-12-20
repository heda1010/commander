import { load, save, json } from "../../lib/state.js";
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
export async function onRequestPost({ request, env }) {
  // light rate limit: 10 tries per minute per IP (edge cache, no KV writes)
  const ip = request.headers.get("cf-connecting-ip") || "x", rk = new Request("https://rl.invalid/" + ip);
  const hit = await caches.default.match(rk), n = hit ? +(await hit.text()) : 0;
  if (n >= 10) return json({ ok: false, error: "rate" }, 429);
  await caches.default.put(rk, new Response(String(n + 1), { headers: { "cache-control": "max-age=60" } }));
  let b; try { b = await request.json(); } catch (e) { return json({ ok: false }, 400); }
  const s = await load(env);
  if (s.winner) return json({ ok: false, winner: s.winner.name }, 409);
  const a = String(b.answer || "").trim().toUpperCase().replace(/[\s-]+/g, "-");
  if ((await sha("fresco:" + a)) !== env.FINAL_HASH) return json({ ok: false });
  const name = String(b.name || "").trim().slice(0, 44).replace(/[^\w .@-]/g, "");
  const bad = (env.BLOCKLIST || "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
  if (!name || bad.some((w) => name.toLowerCase().includes(w))) return json({ ok: false, error: "name" });
  s.winner = { name, at: Date.now() };
  await save(env, s);
  await caches.default.delete(new Request(new URL("/api/state", request.url).toString()));
  return json({ ok: true, winner: name });
}
