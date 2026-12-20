# Fresco

A living painting driven by token holders, with a hidden puzzle. The winner's name or wallet address is engraved in gold across the wall.

## Files
- `index.html` the whole front end. Edit the `PUZZLE` block near the top of the second half of the script to set your words and hashes.
- `functions/api/*.js` the backend (Cloudflare Pages Functions): wall state, solving, admin.
- `lib/state.js` shared wall logic.
- `hash.mjs` makes the sealed answer hashes.

## 1. Write your puzzle
1. Pick three words (letters A-Z only, the moon word at most 7 letters): one for the moon, one shown as sums on the lake, one shown as numbers on the peaks.
2. Run `node hash.mjs WORD1 WORD2 WORD3 WORD1-WORD2-WORD3` (in clue order: moon, water, peaks).
3. Paste the four hashes into `PUZZLE.hashes` in `index.html`, and set `moon`, `water`, `peaks`. Keep the fourth hash for step 3 as FINAL_HASH.
4. Have a few people solve it blind before you launch.

## 2. Put it on GitHub
Create a repo and upload everything in this folder, keeping the folder structure.

## 3. Deploy on Cloudflare Pages (free)
1. Cloudflare dashboard, Workers & Pages, Create, Pages, Connect to Git, pick your repo.
2. Build command: leave empty. Build output directory: `/` (or leave blank). Deploy.
3. Create a KV namespace (Storage & Databases, KV) called `fresco`.
4. Pages project, Settings, Bindings: add a KV binding named `FRESCO` pointing to that namespace.
5. Pages project, Settings, Variables and Secrets. Add:
   - `RPC_URL` your Helius or QuickNode mainnet URL (keep it secret)
   - `MINT` your token's mint address (add after launch)
   - `FINAL_HASH` the fourth hash from step 1
   - `ADMIN_KEY` any long random string
   - optional `BLOCKLIST` comma-separated words that can't appear in the engraved name
   - optional `MIN_BALANCE` minimum tokens to count as a holder (default 1)
   - optional `MAX_SHARE` any wallet holding this fraction of supply or more is ignored (default 0.25, which skips the bonding curve and pools)
   - optional `EXCLUDE` comma-separated wallets to ignore
6. Redeploy after adding bindings and variables.

Until `MINT` is set, the site shows the demo.

## 4. Launch the token
Launch on pump.fun with your site URL, then add the mint as `MINT` and redeploy. Check that the wall fills with real holders. To test beforehand, set `MINT` to any existing token.

## Admin
Remove an engraved name:
`curl -X POST https://YOUR-SITE/api/admin -H "x-admin-key: YOUR_ADMIN_KEY"`

## Know the limits
- Anyone can type any name or address when they solve. It is not verified as theirs.
- Clue unlock progress is tracked in each visitor's browser, and the clues are in the page source. The final answer is checked on the server.
- First solver is decided by the server, but KV is not strictly atomic, so two solves in the same second could both succeed.
- Prizes are paid by you manually. Get legal advice before attaching money to holding or solving.
- `REVEAL` in `index.html` sets how many hours a patch takes to fully appear.
