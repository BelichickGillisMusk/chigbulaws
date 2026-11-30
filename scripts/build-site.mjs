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

// Some posts are newer on the live site than in GitHub. Copy them from the live site
// so this upload doesn't remove or roll them back. Each must show its own title, so a
// fallback homepage never gets saved in their place.
//   always: the live copy replaces the GitHub copy (the Sept 27, 2026 back-to-school edit).
//   missing: never saved to GitHub; skipped once a copy is saved in blog/.
const LIVE_ONLY = [
  ["blog/holiday-parenting-schedules-thanksgiving-new-year.html", "Holiday Parenting Schedules", "missing"],
  ["blog/nigerian-immigration-update-sacramento-2026.html", "Nigerian Families and U.S. Immigration", "missing"],
  ["blog/back-to-school-custody-elk-grove.html", "September 27, 2026", "always"],
];
for (const [rel, title, mode] of LIVE_ONLY) {
  const dest = path.join(out, rel);
  const had = fs.existsSync(dest);
  if (had && mode === "missing") continue;
  let html = "";
  try {
    const res = await fetch("https://chigbulaws.com/" + rel);
    if (res.ok) html = await res.text();
  } catch {}
  if (!html.includes(title)) {
    console.error(`Stopped: could not copy ${rel} from the live site. Don't upload until it's in blog/.`);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
  if (!had) n++;
  console.log(`Kept from the live site: ${rel}`);
}
console.log(`Site files ready in dist/ (${n} files)`);
