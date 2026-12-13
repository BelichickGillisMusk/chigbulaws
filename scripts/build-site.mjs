#!/usr/bin/env node
// Copy only the public site files into dist/, skipping everything listed in .assetsignore.
// Used for a direct upload to Cloudflare Pages:
//   node scripts/build-site.mjs && npx wrangler pages deploy dist --project-name=<project>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "dist");
const patterns = fs.readFileSync(path.join(root, ".assetsignore"), "utf8")
  .split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));

function toRegex(p) {
  const dir = p.endsWith("/");
  const body = (dir ? p.slice(0, -1) : p)
    .replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*");
  return new RegExp("^(.*/)?" + body + (dir ? "(/.*)?$" : "$"));
}
const rules = patterns.map(toRegex);
const skip = (rel) => rel === "dist" || rel.startsWith("dist/") || rel === ".git" || rel.startsWith(".git/") ||
  rules.some((r) => r.test(rel) || r.test(rel + "/"));

fs.rmSync(out, { recursive: true, force: true });
let n = 0;
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, e.name);
    const rel = path.relative(root, abs).split(path.sep).join("/");
    if (skip(rel)) continue;
    if (e.isDirectory()) walk(abs);
    else if (e.isFile()) {
      const dest = path.join(out, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(abs, dest);
      n++;
    }
  }
})(root);

console.log(`Site files ready in dist/ (${n} files)`);
