#!/usr/bin/env node
/**
 * 相对链接检查：README 与 docs/site 不依赖外部网络，但本地链接不能断。
 *
 * 只检查相对路径；绝对 URL、锚点、mailto、javascript、data 跳过。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const FILES = ["README.md", "README.zh-CN.md"];
const SITE_DIR = path.join(ROOT, "docs", "site");

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (/\.html?$/i.test(ent.name)) out.push(full);
  }
  return out;
}

function linksOf(text) {
  const links = [];
  const md = /!?\[[^\]]*\]\(([^)\s]+)\)/g;
  let m;
  while ((m = md.exec(text)) !== null) links.push(m[1]);
  const html = /(?:href|src)=["']([^"']+)["']/gi;
  while ((m = html.exec(text)) !== null) links.push(m[1]);
  return links;
}

function isExternal(link) {
  return /^(?:https?:|mailto:|tel:|javascript:|data:|\/\/|#)/i.test(link) || link.trim() === "";
}

function checkFile(file, rootDir) {
  const text = fs.readFileSync(file, "utf8");
  const missing = [];
  for (let raw of linksOf(text)) {
    if (isExternal(raw)) continue;
    let link = raw.trim().replace(/^<|>$/g, "");
    link = link.split("#")[0].split("?")[0];
    if (!link || link.startsWith("/")) continue;
    const target = path.resolve(path.dirname(file), link);
    if (!fs.existsSync(target)) missing.push({ file: path.relative(ROOT, file), link: raw });
  }
  return missing;
}

const files = [
  ...FILES.map((f) => path.join(ROOT, f)),
  ...walk(SITE_DIR),
];
let total = 0;
let missing = 0;
for (const file of files) {
  if (!fs.existsSync(file)) continue;
  const misses = checkFile(file);
  total += 1;
  missing += misses.length;
  for (const miss of misses) console.error(`[check-doc-links] MISSING ${miss.file}: ${miss.link}`);
}
if (missing > 0) {
  console.error(`[check-doc-links] ${missing} missing link(s) across ${total} file(s)`);
  process.exit(1);
}
console.log(`[check-doc-links] OK: ${total} file(s), 0 missing relative links`);
