/**
 * 发布脚本的仓库标识。
 *
 * 只用于开发/发布，不进入插件运行时；默认指向当前 fork。
 * 可通过 GITHUB_REPOSITORY 覆盖（例如 fork 到其他 owner 时）。
 */
export const GITHUB_REPOSITORY =
  process.env.GITHUB_REPOSITORY || "Noah31415926/DSH-YS-pojia";
export const GITHUB_API = "https://api.github.com";
