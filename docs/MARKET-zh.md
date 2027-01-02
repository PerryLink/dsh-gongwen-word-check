# 公文格式核对（dsh-gongwen-word-check）

面向文秘、公文起草人与办公室核稿人的纯本地只读公文台账核查插件。读取一份或多份 `JSON / YAML / CSV / TSV` 公文台账，依据随包规则库 `rules/gongwen-word-check.yaml`（`GW-001`–`GW-007`）逐行核对发文字号、成文日期、本机关文种清单、主送机关、标题长度上限、跨文件文号唯一性与模板占位符残留，输出可定位到具体行与栏的复核差异清单。

## 核心亮点

- **7 条数据驱动规则**：覆盖发文字号六角括号形式（`GW-001`）、阿拉伯数字成文日期（`GW-002`）、本机关文种清单（`GW-003`）、主送机关填写（`GW-004`）、标题长度本地上限（`GW-005`）、台账内及跨文件文号查重（`GW-006`）与模板占位符排查（`GW-007`）。
- **显式跳过与引文守卫**：`GW-003` 的 `docKinds` 出厂为空，未配置时自动写入 `skipped` 而非静默通过；加载期强制校验规则引文与严重级上限（`warn` / `info`）。
- **完整 Web 工具卡与技能面**：内置 `./client` Web 专用工具卡，并在支持 skills/commands 的 profile 中注册 `gongwen-word-check` 技能与 `/gongwen` 命令。

## 装完后第一句试试

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

默认样例 `samples/quickstart/input/GW-001-unsafe.json` 预期返回 `1 issue(s) — error 0, warn 1, info 0` 与 `skipped: 1`。

## 安装与配置

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

常用配置键：`rulesFile`、`disabledRules`、`onlyRules`、`docKinds`、`maxTitleLength`、`placeholderTerms`、`maxMaterialBytes`。详细规则表见 `docs/configuration.md`，补充说明见 `docs/DETAIL.zh.md`。

## 安全边界与声明

- **纯本地只读**：`network: false`、`writes: []`、`external: []`，不联网、不调用外部模型、不修改用户原件。
- **核对边界**：仅核对公文台账文字字段，不检查公文正本版式（字体、字号、页边距、印章位置）或标点规范；`GW-005` 默认 60 字上限为本地配置而非 GB/T 9704-2012 数值；`GW-007` 默认占位符词表有意排除「某」字。所有结果仅作人工复核参考。
