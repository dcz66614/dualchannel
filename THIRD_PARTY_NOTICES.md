# THIRD_PARTY_NOTICES.md — DualChannel 双通道镜 (P018)

> 初版：FIX-T013-P1-03（2026-11-08）。项目许可：Apache-2.0（见 `LICENSE`，项目书 §11.3 建议）。
> 本文件由 T013 独立复核要求建立、FIX-T013-P1-03 逐项核对、T014 随发布包冻结。
> 以下版本与许可证全部取自 `package-lock.json`（lockfileVersion 3），
> 共 243 个包条目（11 个直接依赖 + 232 个传递依赖）。
> 核对方法：lockfile 中每个条目均有 `license` 字段（0 个缺失）；已安装的 193 个包逐一对照
> `node_modules/<包>/package.json` 的 `license` 与 `version` 字段，与 lockfile
> 0 处不一致（核对脚本与结果见 `evidence/review/FIX_T013_P1-03_REPORT.md` §2）。
> 许可证分布：MIT 219、ISC 13、Apache-2.0 6、BSD-3-Clause 3、CC-BY-4.0 1、BSD-2-Clause 1。无 GPL / LGPL / AGPL / 专有许可证。
> 未安装的 50 个包均为可选平台包（esbuild / rollup 各平台二进制与 fsevents），
> 只在对应平台安装时才会被 npm 引入；其许可证同样按 lockfile 逐项列出。

## 1. 直接依赖（11 个，`package.json` 锁定）

| 包 | 版本（已冻结） | 许可证 | 用途 |
|---|---|---|---|
| @modelcontextprotocol/sdk | 1.32.2 | MIT | MCP 客户端协议（T002/T009 与本地 fixture MCP server 对接） |
| @playwright/test | 1.65.0 | Apache-2.0 | E2E 测试（T010/T012） |
| @types/node | 24.10.1 | MIT | Node 类型声明 |
| @types/react | 19.3.0 | MIT | React 类型声明 |
| @types/react-dom | 19.3.0 | MIT | React DOM 类型声明 |
| @vitejs/plugin-react | 5.2.0 | MIT | Vite React 插件（构建） |
| react | 19.3.1 | MIT | Dashboard UI |
| react-dom | 19.3.1 | MIT | Dashboard UI |
| typescript | 5.9.3 | Apache-2.0 | 类型检查与构建 |
| vite | 7.3.7 | MIT | 前端构建 |
| vitest | 4.1.12 | MIT | TS 单元测试 |

## 2. 完整传递依赖清单（232 个，按字母序）

直接依赖已在 §1 列出，本节只列传递依赖。两节合计即 lockfile 全部 243 个包。
“已安装”指本机（linux-x64）`node_modules/` 中存在该包；“未安装”均为可选平台包。

| 包 | 版本（已冻结） | 许可证 | 已安装（linux-x64） |
|---|---|---|---:|
| @babel/code-frame | 7.29.7 | MIT | 是 |
| @babel/compat-data | 7.29.7 | MIT | 是 |
| @babel/core | 7.29.13 | MIT | 是 |
| @babel/generator | 7.29.13 | MIT | 是 |
| @babel/helper-compilation-targets | 7.29.13 | MIT | 是 |
| @babel/helper-globals | 7.29.7 | MIT | 是 |
| @babel/helper-module-imports | 7.29.7 | MIT | 是 |
| @babel/helper-module-transforms | 7.29.13 | MIT | 是 |
| @babel/helper-plugin-utils | 7.29.7 | MIT | 是 |
| @babel/helper-string-parser | 7.29.13 | MIT | 是 |
| @babel/helper-validator-identifier | 7.29.7 | MIT | 是 |
| @babel/helper-validator-option | 7.29.7 | MIT | 是 |
| @babel/helpers | 7.29.13 | MIT | 是 |
| @babel/parser | 7.29.13 | MIT | 是 |
| @babel/plugin-transform-react-jsx-self | 7.29.7 | MIT | 是 |
| @babel/plugin-transform-react-jsx-source | 7.29.7 | MIT | 是 |
| @babel/template | 7.29.7 | MIT | 是 |
| @babel/traverse | 7.29.13 | MIT | 是 |
| @babel/types | 7.29.11 | MIT | 是 |
| @esbuild/aix-ppc64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/android-arm | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/android-arm64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/android-x64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/darwin-arm64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/darwin-x64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/freebsd-arm64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/freebsd-x64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-arm | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-arm64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-ia32 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-loong64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-mips64el | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-ppc64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-riscv64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-s390x | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/linux-x64 | 0.28.2 | MIT | 是 |
| @esbuild/netbsd-arm64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/netbsd-x64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/openbsd-arm64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/openbsd-x64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/openharmony-arm64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/sunos-x64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/win32-arm64 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/win32-ia32 | 0.28.2 | MIT | 否（可选平台包） |
| @esbuild/win32-x64 | 0.28.2 | MIT | 否（可选平台包） |
| @hono/node-server | 2.1.6 | MIT | 是 |
| @jridgewell/gen-mapping | 0.3.13 | MIT | 是 |
| @jridgewell/remapping | 2.3.5 | MIT | 是 |
| @jridgewell/resolve-uri | 3.1.2 | MIT | 是 |
| @jridgewell/sourcemap-codec | 1.6.0 | MIT | 是 |
| @jridgewell/trace-mapping | 0.3.31 | MIT | 是 |
| @rolldown/pluginutils | 1.0.0-rc.3 | MIT | 是 |
| @rollup/rollup-android-arm-eabi | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-android-arm64 | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-android-x64 | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-darwin-arm64 | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-darwin-x64 | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-freebsd-arm64 | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-freebsd-x64 | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-arm-gnueabihf | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-arm-musleabihf | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-arm64-gnu | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-arm64-musl | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-loong64-gnu | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-loong64-musl | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-ppc64-gnu | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-ppc64-musl | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-riscv64-gnu | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-riscv64-musl | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-s390x-gnu | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-linux-x64-gnu | 4.68.0 | MIT | 是 |
| @rollup/rollup-linux-x64-musl | 4.68.0 | MIT | 是 |
| @rollup/rollup-openbsd-x64 | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-openharmony-arm64 | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-win32-arm64-msvc | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-win32-ia32-msvc | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-win32-x64-gnu | 4.68.0 | MIT | 否（可选平台包） |
| @rollup/rollup-win32-x64-msvc | 4.68.0 | MIT | 否（可选平台包） |
| @standard-schema/spec | 1.1.0 | MIT | 是 |
| @types/babel__core | 7.20.5 | MIT | 是 |
| @types/babel__generator | 7.27.0 | MIT | 是 |
| @types/babel__template | 7.4.4 | MIT | 是 |
| @types/babel__traverse | 7.28.0 | MIT | 是 |
| @types/chai | 5.2.3 | MIT | 是 |
| @types/deep-eql | 4.0.2 | MIT | 是 |
| @types/estree | 1.0.10 | MIT | 是 |
| @vitest/expect | 4.1.12 | MIT | 是 |
| @vitest/mocker | 4.1.12 | MIT | 是 |
| @vitest/pretty-format | 4.1.12 | MIT | 是 |
| @vitest/runner | 4.1.12 | MIT | 是 |
| @vitest/snapshot | 4.1.12 | MIT | 是 |
| @vitest/spy | 4.1.12 | MIT | 是 |
| @vitest/utils | 4.1.12 | MIT | 是 |
| accepts | 2.0.0 | MIT | 是 |
| ajv | 8.20.0 | MIT | 是 |
| ajv-formats | 3.0.1 | MIT | 是 |
| assertion-error | 2.0.1 | MIT | 是 |
| baseline-browser-mapping | 2.11.35 | Apache-2.0 | 是 |
| body-parser | 2.4.0 | MIT | 是 |
| body-parser/node_modules/content-type | 2.1.0 | MIT | 是 |
| browserslist | 4.29.5 | MIT | 是 |
| bytes | 3.1.2 | MIT | 是 |
| call-bind-apply-helpers | 1.0.2 | MIT | 是 |
| call-bound | 1.0.4 | MIT | 是 |
| caniuse-lite | 1.0.30001823 | CC-BY-4.0 | 是 |
| chai | 6.3.0 | MIT | 是 |
| content-disposition | 2.0.1 | MIT | 是 |
| content-type | 1.0.5 | MIT | 是 |
| convert-source-map | 2.0.0 | MIT | 是 |
| cookie | 0.7.2 | MIT | 是 |
| cookie-signature | 1.2.2 | MIT | 是 |
| cors | 2.8.6 | MIT | 是 |
| cross-spawn | 7.0.6 | MIT | 是 |
| csstype | 3.2.3 | MIT | 是 |
| debug | 4.4.3 | MIT | 是 |
| depd | 2.0.0 | MIT | 是 |
| dunder-proto | 1.0.1 | MIT | 是 |
| ee-first | 1.1.1 | MIT | 是 |
| electron-to-chromium | 1.5.478 | ISC | 是 |
| encodeurl | 2.0.1 | MIT | 是 |
| es-define-property | 1.0.1 | MIT | 是 |
| es-errors | 1.3.0 | MIT | 是 |
| es-module-lexer | 2.3.2 | MIT | 是 |
| es-object-atoms | 1.1.2 | MIT | 是 |
| esbuild | 0.28.2 | MIT | 是 |
| escalade | 3.2.0 | MIT | 是 |
| escape-html | 1.0.3 | MIT | 是 |
| estree-walker | 3.0.3 | MIT | 是 |
| etag | 1.8.1 | MIT | 是 |
| eventsource | 3.0.7 | MIT | 是 |
| eventsource-parser | 3.1.1 | MIT | 是 |
| expect-type | 1.4.0 | Apache-2.0 | 是 |
| express | 5.3.0 | MIT | 是 |
| express-rate-limit | 8.7.3 | MIT | 是 |
| express/node_modules/content-type | 2.1.0 | MIT | 是 |
| fast-deep-equal | 3.1.3 | MIT | 是 |
| fast-uri | 3.1.9 | BSD-3-Clause | 是 |
| fdir | 6.5.0 | MIT | 是 |
| finalhandler | 2.1.1 | MIT | 是 |
| forwarded | 0.2.0 | MIT | 是 |
| fresh | 2.0.0 | MIT | 是 |
| fsevents | 2.3.3 | MIT | 否（可选平台包） |
| function-bind | 1.1.2 | MIT | 是 |
| gensync | 1.0.0-beta.2 | MIT | 是 |
| get-intrinsic | 1.3.0 | MIT | 是 |
| get-proto | 1.0.1 | MIT | 是 |
| gopd | 1.2.0 | MIT | 是 |
| has-symbols | 1.1.0 | MIT | 是 |
| hasown | 2.0.4 | MIT | 是 |
| hono | 4.13.17 | MIT | 是 |
| http-errors | 2.0.1 | MIT | 是 |
| iconv-lite | 0.7.3 | MIT | 是 |
| inherits | 2.0.4 | ISC | 是 |
| ip-address | 10.7.6 | MIT | 是 |
| ipaddr.js | 1.9.1 | MIT | 是 |
| is-promise | 4.0.0 | MIT | 是 |
| isexe | 2.0.0 | ISC | 是 |
| jose | 6.2.15 | MIT | 是 |
| js-tokens | 4.0.0 | MIT | 是 |
| jsesc | 3.1.0 | MIT | 是 |
| json-schema-traverse | 1.0.0 | MIT | 是 |
| json-schema-typed | 8.0.2 | BSD-2-Clause | 是 |
| json5 | 2.2.3 | MIT | 是 |
| lru-cache | 5.1.1 | ISC | 是 |
| magic-string | 0.30.21 | MIT | 是 |
| math-intrinsics | 1.1.0 | MIT | 是 |
| media-typer | 1.1.1 | MIT | 是 |
| merge-descriptors | 2.0.0 | MIT | 是 |
| mime-db | 1.54.0 | MIT | 是 |
| mime-types | 3.0.2 | MIT | 是 |
| ms | 2.1.3 | MIT | 是 |
| nanoid | 3.3.20 | MIT | 是 |
| negotiator | 1.1.0 | MIT | 是 |
| negotiator/node_modules/content-type | 2.1.0 | MIT | 是 |
| node-releases | 2.0.63 | MIT | 是 |
| object-assign | 4.1.1 | MIT | 是 |
| object-inspect | 1.13.4 | MIT | 是 |
| obug | 2.2.1 | MIT | 是 |
| on-finished | 2.4.2 | MIT | 是 |
| once | 1.4.0 | ISC | 是 |
| parseurl | 1.3.3 | MIT | 是 |
| path-key | 3.1.1 | MIT | 是 |
| path-to-regexp | 8.4.2 | MIT | 是 |
| pathe | 2.0.3 | MIT | 是 |
| picocolors | 1.1.1 | ISC | 是 |
| picomatch | 4.0.7 | MIT | 是 |
| pkce-challenge | 5.0.1 | MIT | 是 |
| playwright | 1.65.0 | Apache-2.0 | 是 |
| playwright-core | 1.65.0 | Apache-2.0 | 是 |
| postcss | 8.5.32 | MIT | 是 |
| proxy-addr | 2.0.8 | MIT | 是 |
| qs | 6.17.1 | BSD-3-Clause | 是 |
| range-parser | 1.3.0 | MIT | 是 |
| raw-body | 3.0.2 | MIT | 是 |
| react-refresh | 0.18.0 | MIT | 是 |
| require-from-string | 2.0.2 | MIT | 是 |
| rollup | 4.68.0 | MIT | 是 |
| router | 2.2.0 | MIT | 是 |
| safer-buffer | 2.1.2 | MIT | 是 |
| scheduler | 0.28.0 | MIT | 是 |
| semver | 6.3.2 | ISC | 是 |
| send | 1.2.1 | MIT | 是 |
| serve-static | 2.2.1 | MIT | 是 |
| setprototypeof | 1.2.0 | ISC | 是 |
| shebang-command | 2.0.0 | MIT | 是 |
| shebang-regex | 3.0.0 | MIT | 是 |
| side-channel | 1.1.1 | MIT | 是 |
| side-channel-list | 1.0.1 | MIT | 是 |
| side-channel-map | 1.0.1 | MIT | 是 |
| side-channel-weakmap | 1.0.2 | MIT | 是 |
| siginfo | 2.0.0 | ISC | 是 |
| source-map-js | 1.2.2 | BSD-3-Clause | 是 |
| stackback | 0.0.2 | MIT | 是 |
| statuses | 2.0.2 | MIT | 是 |
| std-env | 4.3.0 | MIT | 是 |
| tinybench | 2.9.0 | MIT | 是 |
| tinyexec | 1.3.1 | MIT | 是 |
| tinyglobby | 0.2.17 | MIT | 是 |
| tinyrainbow | 3.2.0 | MIT | 是 |
| toidentifier | 1.0.1 | MIT | 是 |
| type-is | 2.1.0 | MIT | 是 |
| type-is/node_modules/content-type | 2.1.0 | MIT | 是 |
| undici-types | 7.16.0 | MIT | 是 |
| unpipe | 1.0.0 | MIT | 是 |
| update-browserslist-db | 1.3.4 | MIT | 是 |
| vary | 1.1.2 | MIT | 是 |
| which | 2.0.2 | ISC | 是 |
| why-is-node-running | 2.3.0 | MIT | 是 |
| wrappy | 1.0.2 | ISC | 是 |
| yallist | 3.1.1 | ISC | 是 |
| zod | 4.6.7 | MIT | 是 |
| zod-to-json-schema | 3.25.2 | ISC | 是 |

## 3. 许可证文本与归属说明

- 各依赖的完整许可证文本随包本身发布，见 `node_modules/<包>/LICENSE*`（或包内 `license` 文件）；
  本文件只登记包名、锁定版本与 SPDX 许可证标识，不复制 243 份全文。
- MIT / ISC / BSD-2-Clause / BSD-3-Clause / Apache-2.0 均为宽松许可证，发布时保留其版权声明即合规；
  `caniuse-lite`（CC-BY-4.0）为浏览器兼容性数据文件，署名要求由包内自带声明满足。
- 本项目自身代码采用 Apache-2.0（见根目录 `LICENSE`），与任一依赖的许可证均无冲突。
- 任何新增依赖必须先记入本文件并核对许可证，不得在发布时才补记。

## 4. 非 npm 依赖

- Python Reference Oracle（`oracle/python/`）只用 Python 3.12 标准库，运行时零第三方依赖。
- 客户端 Cline CLI 3.0.74 与 Goose CLI 1.57.0 为 T001 实测的外部工具（须另行安装，见 `README.md`），
  不是本仓库的 npm 依赖；其许可证见各自上游发布，不在本文件登记。
- 32 个 fixtures 与 64 组合证据均为本项目合成数据，无第三方内容。
