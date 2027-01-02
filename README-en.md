# dsh-gongwen-word-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Offline read-only local plugin
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **8,571** (2026-10-07 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-gongwen-word-check); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Overview

`dsh-gongwen-word-check` is an offline, read-only DeepSeek Harness (DSH) plugin for office secretaries, drafters, and document reviewers. It reads one or more official document registers (JSON, YAML, CSV, or TSV) and evaluates each row against the bundled ruleset `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) to surface row-and-column discrepancies in document numbers, issue dates, document types, primary recipients, title length, duplicate numbers, and leftover template placeholders.

![dsh-gongwen-word-check tool card screenshot](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## Quick Start

1. Install the plugin:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

### Try this first after install

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

*(Bundled sample: `samples/quickstart/input/GW-001-unsafe.json`)*


2. Enable it in your profile patch (defaults use `rules/gongwen-word-check.yaml` automatically):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. Verify registration and run the bundled sample (run `pnpm run build` first if installing from source):

```sh
# macOS / Linux
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
# Windows PowerShell
dsh --profile <name> --dump-config | Select-String 'dsh-gongwen-word-check'

node samples/quickstart/run.mjs
```

Or try a first prompt in chat: *"Use `gongwen_word_check` to audit `./register.csv` and list all issues and skipped rules."*

> **CSV encoding tip**: When exporting from Excel or WPS on Windows, save as **CSV UTF-8 (Comma delimited)** to avoid garbled Chinese characters.

Expected output summary: `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` and `skipped: 1` (matching `samples/quickstart/expected/result.json`). Uninstall via `dsh plugin --profile <name> remove dsh-gongwen-word-check`.

## Core Capabilities

- **Data-driven 7-rule register audit**: Checks hexagonal brackets in document numbers (`GW-001`), parseable issue dates (`GW-002`), organization-configured document types (`GW-003`), primary recipients (`GW-004`), title length threshold (`GW-005`), intra-register and cross-file duplicate document numbers (`GW-006`), and template placeholders (`GW-007`).
- **Multi-format read-only ingestion**: Accepts JSON, YAML, CSV, or TSV via `file`, `files`, or inline `material` without modifying source files, returning non-fatal parse `warnings` alongside findings.
- **Explicit skips and citation guards**: `GW-003` ships with an empty allowed-types list and self-reports under `skipped` rather than passing silently; load-time guards verify every rule citation and cap severities at `warn` or `info`.
- **Full 0.3.x surface**: Ships a dedicated Web UI tool card (`./client`), plus the `gongwen-word-check` skill and `/gongwen` command when supported by the active profile.

## How It Works

The plugin executes purely deterministic in-memory matching: after parsing the register rows, it evaluates the versioned YAML ruleset and emits structured `issues`, `skipped`, `clean`, `execution`, and `warnings` fields, with optional Markdown rendering (`output.render`) and SARIF export.

![dsh-gongwen-word-check boundary and flow diagram](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## Commands, Tools & UI

- **Tool**: `gongwen_word_check` (supports `file`, `files`, and `material`; full parameter and rule tables live in [docs/configuration.md](docs/configuration.md)).
- **Skill & Command**: Registers the `gongwen-word-check` skill and `/gongwen` command in profiles that expose skills/commands; the tool remains directly callable in minimal profiles.
- **UI**: Provides a dedicated Web UI tool card via `./client`. Additional design notes are available in [docs/DETAIL.md](docs/DETAIL.md).

## Configuration

Key options include `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms`, and `maxMaterialBytes`. See [docs/configuration.md](docs/configuration.md) for the complete schema, rule catalog, and standard references.

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## Security Boundaries, Permissions & Known Limitations

- **Permissions**: Purely local, read-only ESM plugin (`network: false`, `writes: []`) with zero outbound network traffic, model calls, or file mutations.
- **Audit Scope**: Inspects **register text fields only**, not physical document layout (fonts, margins, seal placement) or punctuation standards. Outputs are factual discrepancy lists for human reviewers, never compliance rulings.
- **Local Defaults**: The 60-character limit in `GW-005` is a local default rather than a GB/T 9704-2012 requirement; `GW-007` intentionally excludes the character `某` from its default placeholder list to avoid false positives on redacted titles.

## Compatibility

- **Host & Runtime**: DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`, Node.js `>=24.9.0 <25 || >=26.13.1`, and `pnpm@11.7.0`.
- **Matrix & History**: See [docs/compatibility.md](docs/compatibility.md) and [CHANGELOG.md](CHANGELOG.md).

## Extensions & Advanced Usage

- **Custom Rulesets**: Copy `rules/gongwen-word-check.yaml` and point `rulesFile` to your custom YAML to adapt rules or vocabularies without touching TypeScript.
- **Cross-File Deduplication & CI**: Pass multiple registers via `files` to detect duplicate document numbers (`GW-006`) across batches, or export SARIF for automated review pipelines.

## FAQ

**Why does a Chinese-character date like 「二〇二六年三月十五日」 trigger a warning?**
`GW-002` follows GB/T 9704-2012 clause 7.3.5.4 and parses Arabic-numeral dates (such as `2026-03-15` or `2026年3月15日`). Chinese-numeral dates are reported as unparseable so reviewers can normalize them or disable the rule via `disabledRules`.

**Will `GW-003` silently pass if `docKinds` is left empty?**
No. When `docKinds` is empty, `GW-003` explicitly records itself in `skipped` with a clear reason so an empty `issues` list is never mistaken for a full pass.

**Can I pass Excel or Word files directly?**
The tool reads JSON, YAML, CSV, and TSV directly. Export Excel/Word tables to CSV/TSV first, or let the assistant convert them in chat before calling the tool.

## Ecosystem & Interoperability

Part of the [PerryLink](https://github.com/PerryLink) DeepSeek Harness plugin family, pairing naturally with `dsh-gongwen-flow-check` for dispatch workflow checks. Browse all 99 plugins and statuses in [docs/family.md](docs/family.md).

## Development & License

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` runs type-checking, Vitest tests, client syntax validation (`check:client`), citation guards (`check:citations`), README sync checks, self-contained verification, and lockfile drift checks. Licensed under [Apache-2.0](LICENSE).

<!-- automd:footer -->
