// Usage: node hash.mjs ZEUS ARES ATHENA ZEUS-ARES-ATHENA
import { createHash } from "node:crypto";
for (const w of process.argv.slice(2)) {
  const a = w.trim().toUpperCase().replace(/[\s-]+/g, "-");
  console.log(a, createHash("sha256").update("fresco:" + a).digest("hex"));
}
