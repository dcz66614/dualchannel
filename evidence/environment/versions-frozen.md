# P018 T001 — 版本冻结清单

冻结时间：2026-11-07 21:31 GMT（最终完整 probe 运行 `evidence/s0/probe-runs/2026-11-07_21-31-26-150/`）。
以下版本为本机实测可用版本；冻结后不自动更新。更新任一客户端版本必须重新运行 32×2 矩阵。

| 组件 | 冻结版本 | 来源 |
|---|---|---|
| Node.js | v24.22.1 | VM 预装，`node --version` |
| npm | 10.9.4 | VM 预装，`npm --version` |
| Python | 3.12.3（命令为 `python3`；本机无裸 `python`，见 environment.md §2） | VM 预装，`python3 --version` |
| Git | 2.43.0 | VM 预装，`git --version` |
| Cline CLI | 3.0.74 | npm 官方包 `cline@3.0.74`（`npm install -g cline`，tarball `https://registry.npmjs.org/cline/-/cline-3.0.74.tgz`；`npm view cline version` 核验一致） |
| Goose CLI | 1.57.0 | 官方 stable 通道二进制 `goose-x86_64-unknown-linux-gnu.tar.bz2`（`https://github.com/aaif-goose/goose/releases/download/stable/download_cli.sh`，`CONFIGURE=false` 安装；`goose --version` 输出 ` 1.57.0`） |

## 依赖来源

- 项目自身：`package.json` 无运行时依赖、无开发依赖，仅定义 `probe:clients` 脚本（`node scripts/probe/probe-clients.mjs`）；无 `package-lock.json`（无依赖可锁）。T002+ 引入依赖时再生成 lockfile。
- Cline CLI：npm 全局安装，321 个包（安装时输出），落盘 `/home/hatch/.npm-global/lib/node_modules/cline`。
- Goose CLI：单二进制，落盘 `/home/hatch/.local/bin/goose`，无 npm 依赖。
- Mock LLM / MCP stub / probe 编排：仅 Node.js 内置模块（`node:http`、`node:fs`、`node:child_process`、`node:readline` 等），零第三方依赖。
- 许可证（按官方项目声明）：Cline Apache-2.0；Goose Apache-2.0。T013 再独立复核。

## 冻结模型与假 key

- Mock 模型名：`dualchannel-deterministic-v1`（固定 canned 响应，不做推理）。
- 假 key：`<REDACTED>`（固定假值，非真实凭证）。
