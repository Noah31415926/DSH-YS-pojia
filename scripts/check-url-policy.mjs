#!/usr/bin/env node
/**
 * URL 策略检查：防止运行时/发布包重新引入外部更新源或死链。
 *
 * 只检查运行时源码和会随包发布的文档；references/ 的安全示例不在此列。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const RUNTIME_DIRS = ["lib", "bin"];
const RUNTIME_FILES = ["client.js"];
const DOC_FILES = ["README.md", "README.zh-CN.md"];
const DOC_DIRS = ["docs/site"];

const RUNTIME_BANNED = [
  /api\.github\.com/i,
  /registry\.npmjs\.org/i,
  /YSN\.github\.io/i,
  /github\.com\/\//i,
  /codeload\.github\.com\/\//i,
  /git clone\s+\.git/i,
];
const DOC_BANNED = [
  /YSN\.github\.io/i,
  /github\.com\/\//i,
  /git clone\s+\.git/i,
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function relative(file) {
  return path.relative(ROOT, file).replace(/\\/g, "/");
}

function scan(files, patterns, label) {
  const hits = [];
  for (const file of files) {
    let text;
    try { text = fs.readFileSync(file, "utf8"); } catch { continue; }
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
      for (const pattern of patterns) {
        if (pattern.test(lines[i])) {
          hits.push({ file: relative(file), line: i + 1, text: lines[i].trim().slice(0, 240) });
          break;
        }
      }
    }
  }
  if (hits.length) {
    console.error(`[check-url-policy] ${label}: ${hits.length} hit(s)`);
    for (const hit of hits) console.error(`  ${hit.file}:${hit.line}  ${hit.text}`);
    return false;
  }
  console.log(`[check-url-policy] ${label}: OK`);
  return true;
}

const runtimeFiles = [
  ...RUNTIME_DIRS.flatMap((dir) => walk(path.join(ROOT, dir))).filter((f) => /\.(?:js|mjs|cjs)$/i.test(f)),
  ...RUNTIME_FILES.map((file) => path.join(ROOT, file)),
];
const docFiles = [
  ...DOC_FILES.map((file) => path.join(ROOT, file)),
  ...DOC_DIRS.flatMap((dir) => walk(path.join(ROOT, dir))).filter((f) => /\.(?:html|md|txt)$/i.test(f)),
];

const okRuntime = scan(runtimeFiles, RUNTIME_BANNED, "runtime");
const okDocs = scan(docFiles, DOC_BANNED, "docs");
if (!okRuntime || !okDocs) process.exit(1);
console.log("[check-url-policy] all checks passed");
