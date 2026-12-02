#!/usr/bin/env node
/**
 * 生成 assets/version-manifest.json。
 *
 * 运行时不访问 GitHub/npm；构建时把当前包版本与 git commit 固化到包内。
 * 没有 git 或非 git 工作区时 commit 写 "unknown"。
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const pkgPath = path.join(ROOT, "package.json");
const outPath = path.join(ROOT, "assets", "version-manifest.json");
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));

let previous = null;
try { previous = JSON.parse(fs.readFileSync(outPath, "utf8")); } catch { /* 首次生成 */ }

let commit = "unknown";
try {
  commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim() || "unknown";
} catch {
  /* 非 git 环境：保留 unknown */
}

const builtAt = previous
  && previous.schema === 1
  && previous.version === String(pkg.version || "0.0.0")
  && previous.commit === commit
  && previous.builtAt
  ? previous.builtAt
  : new Date().toISOString();

const manifest = {
  schema: 1,
  version: String(pkg.version || "0.0.0"),
  commit,
  builtAt,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log(`[build-version-manifest] ${path.relative(ROOT, outPath)} ${manifest.version} ${commit}`);
