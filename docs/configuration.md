# dsh-gongwen-word-check 配置与规则参考

本文档列出 `dsh-gongwen-word-check` 的全部插件配置键、规则表（`GW-001`–`GW-007`）、工具参数、材料格式与依据标准。

## 插件配置键

全部可调参数定义在 `src/config.ts` 的 Schemastery `Config` 中，可在 `cordis.yml` / profile patch 中覆盖。按 `id` 覆盖会替换整行，请重述所有需要的键。

| 键 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `rulesFile` | `string` | `rules/gongwen-word-check.yaml` | 规则库文件路径（相对插件包根目录） |
| `disabledRules` | `string[]` | `[]` | 停用的规则 ID 列表；停用条目会逐条记录在 `skipped` 中 |
| `onlyRules` | `string[]` | `[]` | 仅执行指定的规则 ID；留空表示执行全部规则 |
| `docKinds` | `string[]` | `[]` | 本机关允许的文种清单；留空沿规则包取值（出厂为空） |
| `maxTitleLength` | `number` | `0` | 标题长度上限；`0` 表示沿规则包取值（出厂 `60`） |
| `placeholderTerms` | `string[]` | `[]` | 模板占位符词表；留空沿规则包取值（出厂不含「某」） |
| `maxMaterialBytes` | `number` | `20971520` | 单份材料读取字节上限 |

## 规则清单（`rules/gongwen-word-check.yaml`）

| 规则 | 核对内容 | 严重级 | 依据类别 |
|---|---|---|---|
| `GW-001` | `发文字号` 符合「机关代字〔年份〕序号」，年份用六角括号〔〕括入 | `warn` | `derived-from-principle` |
| `GW-002` | `成文日期` 可解析，且不晚于核对日 | `warn` | `derived-from-principle` |
| `GW-003` | `文种` 取自本机关配置的取值清单（出厂为空，未配置时进入 `skipped`） | `info` | `institutional-configuration` |
| `GW-004` | `主送机关` 已填写 | `warn` | `derived-from-principle` |
| `GW-005` | `标题` 未超过配置的长度上限（出厂默认 60 字，为本地配置而非国标数值） | `warn` | `derived-from-principle` |
| `GW-006` | `发文字号` 在台账内唯一（传入 `files` 时跨文件去重） | `warn` | `derived-from-principle` |
| `GW-007` | `标题` 不残留未替换的模板占位符（有意排除「某」字） | `warn` | `derived-from-principle` |

## 工具与入口参数

- **工具名**：`gongwen_word_check`
- **技能与命令**：在提供 skills/commands 的 profile 中自动注册 `gongwen-word-check` 技能与 `/gongwen` 命令；自带 Web 专用工具卡（`./client`）。
- **输入方式**：支持 `file`（单文件路径）、`files`（多文件路径，支持跨文件文号查重）或 `material`（内联 JSON/YAML/CSV/TSV 内容）。
- **结构化输出**：返回 `issues`、`skipped`、`clean`、`execution` 与非致命读取提示 `warnings`，可按需导出 SARIF；Markdown 报告由 `output.render` 渲染。

## 依据的标准与核验边界

| 文件 | 文号与核验状态 | 引用规则 |
|---|---|---|
| 《党政机关公文格式》 | GB/T 9704-2012（推荐性国家标准；2026-10-07 逐字核对，见 `rules/evidence/clause-verification-gbt9704.md`） | `GW-001`, `GW-002`, `GW-004`, `GW-005`, `GW-007` |
| 《党政机关公文处理工作条例》 | 中办发〔2012〕14号（自 2012-07-01 施行；全文已逐字核对） | `GW-003`, `GW-006` |

- 核对对象为**公文台账登记的文字**而非公文正本版式（字体、字号、页边距、印章位置均不在核对范围），因此规则 `kind` 保持 `derived-from-principle`（最高 `warn`）或 `institutional-configuration`（最高 `info`）。
- 未取得部分（GB/T 9704-2012 第 11 章式样图、GB/T 15834、GB/T 15835、GB 3100/3101/3102）不据此新增标点或数字版式规则；已废止的 GB/T 9704—1999 与 1988 版不引用。
