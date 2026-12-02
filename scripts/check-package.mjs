#!/usr/bin/env node
/**
 * 包内容检查：确保 profiles、bench、图片、version-manifest 随包，
 * 并确保开发 release 脚本不进入 npm 包。
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const REQUIRED = [
  "profiles/ctf-x.md",
  "profiles/redteam-max.md",
  "profiles/stealth.md",
  "bench.mjs",
  "qq-group.png",
  "assets/version-manifest.json",
];
const FORBIDDEN = [
  "scripts/make-release.mjs",
  "scripts/make-release2.mjs",
  "scripts/update-release.mjs",
  "scripts/update-repo-desc.mjs",
  "scripts/release-config.mjs",
  "scripts/redteam-setup.sh",
];

function runPack() {
  const raw = execFileSync("npm", ["pack", "--dry-run", "--json"], {
    cwd: ROOT,
    encoding: "utf8",
    shell: true,
    maxBuffer: 8 * 1024 * 1024,
  });
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start < 0 || end < start) throw new Error("npm pack returned non-JSON output");
  const parsed = JSON.parse(raw.slice(start, end + 1));
  return Array.isArray(parsed) ? parsed[0] : parsed;
}

const pack = runPack();
const paths = new Set((pack.files || []).map((f) => String(f.path).replace(/\\/g, "/")));
const missing = REQUIRED.filter((p) => !paths.has(p));
const presentForbidden = FORBIDDEN.filter((p) => paths.has(p));

console.log(`[check-package] ${pack.entryCount || paths.size} files, size=${pack.size}, unpacked=${pack.unpackedSize}`);
for (const p of REQUIRED) console.log(`  required ${p}: ${paths.has(p) ? "OK" : "MISSING"}`);

if (missing.length || presentForbidden.length) {
  if (missing.length) console.error(`[check-package] missing: ${missing.join(", ")}`);
  if (presentForbidden.length) console.error(`[check-package] forbidden present: ${presentForbidden.join(", ")}`);
  process.exit(1);
}
console.log("[check-package] OK");
