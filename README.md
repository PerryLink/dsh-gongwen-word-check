# dsh-gongwen-word-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · 轴1 执行隔离：Plugin Local-Only（插件零外联） · 轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（非 `E2E-Airgapped` 自证，取决于宿主机模型端点）
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**8,571**（2026-10-07 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-gongwen-word-check)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->


### 装完后第一句试试

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

## 简介

`dsh-gongwen-word-check` 是一款面向文秘、公文起草人与办公室核稿人的 DeepSeek Harness（DSH）纯本地只读核查插件。插件读取一份或多份公文台账（JSON、YAML、CSV 或 TSV），依据随包规则库 `rules/gongwen-word-check.yaml`（`GW-001`–`GW-007`）逐行核对发文字号六角括号形式、成文日期可解析性、本机关文种清单、主送机关填写、标题长度上限、文号唯一性及模板占位符残留，输出精确到行与栏的复核差异清单。

![dsh-gongwen-word-check 工具卡片截图](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## 快速上手

1. 安装插件：

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. 在 profile patch 中启用插件（不带 `config` 时自动使用随包默认规则库 `rules/gongwen-word-check.yaml`）：

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. 验证插件已加载，并在对话中直接试跑随包样例（或本地运行脚本）：

```sh
# macOS / Linux
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
# Windows (PowerShell)
dsh --profile <name> --dump-config | Select-String 'dsh-gongwen-word-check'
# 本地样例复现（需先 pnpm run build）
node samples/quickstart/run.mjs
```

> **装完后直接发给 DSH 的第一句话**：`用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。`（也可直接输入 `/gongwen <台账文件路径>`）。  
> **手里是 Excel（`.xlsx`）或 Word（`.docx`）怎么办？** 本插件纯本地只读解析 `JSON / YAML / CSV / TSV`（不直接解析 Office/PDF/扫描件）。在 Excel 或 WPS 中点击 **文件 → 另存为 → CSV UTF-8（逗号分隔）**（务必选 **UTF-8** 而非默认 ANSI/GBK）即可直接拖入核查。

样例输出摘要为 `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` 与 `skipped: 1`（对应 `samples/quickstart/expected/result.json`）。卸载请执行 `dsh plugin --profile <name> remove dsh-gongwen-word-check`。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **数据驱动的七条公文台账规则**：覆盖发文字号格式（`GW-001`）、成文日期（`GW-002`）、本机关文种清单（`GW-003`）、主送机关（`GW-004`）、标题长度上限（`GW-005`）、台账内及跨文件文号查重（`GW-006`）与模板占位符排查（`GW-007`）。
- **多格式只读解析**：支持通过 `file`、`files` 或内联 `material` 传入 JSON、YAML、CSV、TSV，原件永不修改，并随报告返回非致命解析提示 `warnings`。
- **透明的未执行报告与引文守卫**：`GW-003` 文种清单出厂为空，未配置时自动进入 `skipped` 而非静默通过；每条规则附带逐字核对条款与出处，加载期强制校验严重级上限。
- **0.3.x 完整接入面**：内置 Web 专用工具卡（`./client`），并在支持 skills/commands 的 profile 中自动注册 `gongwen-word-check` 技能与 `/gongwen` 命令。

## 工作原理

插件在内存中进行纯确定性规则匹配：解析台账文件后，将每一行与版本化 YAML 规则库逐条比对，输出结构化的 `issues`、`skipped`、`clean`、`execution` 与 `warnings`，并可按需渲染 Markdown 报告或导出 SARIF。

![dsh-gongwen-word-check 核对边界与流程](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## 命令、工具与界面

- **工具**：`gongwen_word_check`（支持 `file`、`files`、`material` 参数；详细参数与规则对照表见 [配置与规则参考](docs/configuration.md)）。
- **技能与命令**：在启用 skills/commands 的 profile 中提供 `gongwen-word-check` 技能与 `/gongwen` 命令；未启用时直接调用工具仍可正常工作。
- **界面**：通过 `./client` 注册 Web 专用工具卡，在 DSH Web UI 中直接呈现结构化差异清单；另附细节说明见 [docs/DETAIL.zh.md](docs/DETAIL.zh.md)。

## 配置

常用配置键包括 `rulesFile`、`disabledRules`、`onlyRules`、`docKinds`、`maxTitleLength`、`placeholderTerms` 与 `maxMaterialBytes`。完整参数类型、默认值、规则表与依据标准见 [docs/configuration.md](docs/configuration.md)。

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## 安全边界、权限与已知限制

- **运行权限**：纯本地只读 ESM 插件，`network: false`、`writes: []`，不联网、不调用外部模型、不修改用户原件。
- **核对边界**：仅核对**公文台账登记的文字**，不检查公文正本版式（字体、字号、页边距、印章位置）或标点、数字规范；所有结果仅作人工复核差异提示，不构成合规或责任定性结论。
- **本地阈值说明**：`GW-005` 默认 60 字上限为本规则库本地配置而非 GB/T 9704-2012 数值；`GW-007` 占位符词表有意排除「某」字，避免误伤涉密事由正当标题。

## 兼容性

- **宿主与运行时**：DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）、Node.js `^24.22.3 || >=26.13.1`、包管理器 `pnpm@11.7.0`。
- **详细矩阵**：历史版本兼容记录与验证环境见 [docs/compatibility.md](docs/compatibility.md) 与 [CHANGELOG.md](CHANGELOG.md)。

## 扩展与进阶

- **自定义规则库**：复制 `rules/gongwen-word-check.yaml` 并修改 `rulesFile` 指向新路径，即可在不改动 TypeScript 代码的前提下替换规则与词表。
- **跨文件查重与批量流水线**：通过 `files` 一次传入多份台账即可跨文件检测 `GW-006` 重号，或结合 `output.render` 与 SARIF 输出接入 CI 复核流程。

## FAQ

**成文日期写成汉字「二〇二六年三月十五日」为何会报错？**
`GW-002` 依据 GB/T 9704-2012 7.3.5.4 识别阿拉伯数字日期（如 `2026-03-15` 或 `2026年3月15日`），汉字日期会如实提示无法解析，建议统一写法或通过 `disabledRules` 停用该条。

**未配置本机关文种清单时，`GW-003` 会静默通过吗？**
不会。`docKinds` 出厂为空，未配置时 `GW-003` 会明确出现在 `skipped` 列表中并说明原因，确保空 `issues` 不会掩盖未执行的检查。

**支持直接读取 Excel 或 Word 吗？**
插件直接读取 JSON、YAML、CSV 与 TSV；Excel/Word 可先导出为 CSV/TSV 或由对话中的助手代为转换后传入。

## 生态与互操作

本插件属于 [PerryLink](https://github.com/PerryLink) 维护的 DeepSeek Harness 插件家族，可与同系列公文流程核查插件 `dsh-gongwen-flow-check` 搭配使用。完整 99 个插件清单与状态见 [PerryLink 插件家族目录](docs/family.md)。

## 开发与许可证

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` 依次执行类型检查、单元测试、客户端语法检查（`check:client`）、引文守卫（`check:citations`）、README 同步校验、自包含校验与锁文件检查。本项目采用 [Apache-2.0](LICENSE) 许可证。

<!-- automd:footer -->
<!-- /automd:footer -->
