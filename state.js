// Shared wall logic. State lives in Cloudflare KV under the key "state".
export const N = 1000, COLS = 40, ROWS = 25;
export const json = (o, status = 200, h = {}) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...h } });
export const blank = () => ({ holders: {}, owner: Array(N).fill(null), scar: Array(N).fill(0), cracks: 0, winner: null });
export const load = async (env) => (await env.FRESCO.get("state", "json")) || blank();
export const save = (env, s) => env.FRESCO.put("state", JSON.stringify(s));

const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Give a new holder a connected cluster of free patches (deterministic per address).
function claim(s, addr, n) {
  const free = []; for (let i = 0; i < N; i++) if (!s.owner[i]) free.push(i);
  if (!free.length) return [];
  const r = rng(hash(addr)), cells = [], seen = new Set(), q = [free[(r() * free.length) | 0]];
  while (q.length && cells.length < n) {
    const c = q.shift(); if (s.owner[c] || seen.has(c)) continue;
    seen.add(c); cells.push(c); s.owner[c] = addr;
    const x = c % COLS, y = (c / COLS) | 0;
    [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]].sort(() => r() - 0.5).forEach(([dx, dy]) => {
      const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS) q.push(ny * COLS + nx);
    });
    if (!q.length) q.push(free[(r() * free.length) | 0]);
  }
  return cells;
}

// Token balances per owner wallet, from both token programs.
async function balances(env) {
  const out = new Map(), min = +env.MIN_BALANCE || 1;
  for (const prog of ["TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb"]) {
    const res = await fetch(env.RPC_URL, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getProgramAccounts", params: [prog, { encoding: "jsonParsed", filters: [{ memcmp: { offset: 0, bytes: env.MINT } }] }] }),
    });
    const j = await res.json();
    if (!Array.isArray(j.result)) throw new Error("rpc failed");
    for (const a of j.result) { const i = a.account?.data?.parsed?.info; if (!i) continue; const b = +i.tokenAmount.uiAmount; if (b > 0) out.set(i.owner, (out.get(i.owner) || 0) + b); }
  }
  const total = [...out.values()].reduce((a, b) => a + b, 0), cap = +env.MAX_SHARE || 0.25;
  for (const [a, b] of [...out]) if (b < min || (total && b / total >= cap)) out.delete(a); // drops curve/pool vaults, dust and whales
  (env.EXCLUDE || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((x) => out.delete(x));
  return out;
}

export async function sync(env) {
  const s = await load(env);
  let bal; try { bal = await balances(env); } catch (e) { return s; }
  if (!bal.size && Object.keys(s.holders).length) return s; // treat an empty result as an RPC glitch, not a mass sell
  let changed = false;
  for (const a of Object.keys(s.holders)) if (!bal.has(a)) {
    for (const c of s.holders[a].c) { s.owner[c] = null; s.scar[c] = Math.min(5, s.scar[c] + 1); s.cracks++; }
    delete s.holders[a]; changed = true;
  }
  for (const [a, b] of bal) if (!s.holders[a]) {
    s.holders[a] = { f: Date.now(), c: claim(s, a, Math.max(1, Math.round(Math.log10(b + 1) * 1.5))) }; changed = true;
  }
  if (changed) await save(env, s);
  return s;
}
