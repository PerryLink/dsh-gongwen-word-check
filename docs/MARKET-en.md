# Official Document Format Check (`dsh-gongwen-word-check`)

An offline, read-only DeepSeek Harness (DSH) plugin for office secretaries, drafters, and document reviewers. It reads one or more `JSON / YAML / CSV / TSV` official document registers and evaluates each row against `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) to surface row-and-column discrepancies in document numbers, issue dates, document types, primary recipients, title length, cross-file duplicate numbers, and template placeholders.

## Highlights

- **7 data-driven register rules**: Covers hexagonal brackets in document numbers (`GW-001`), parseable Arabic-numeral issue dates (`GW-002`), organization-configured document types (`GW-003`), primary recipients (`GW-004`), local title length limit (`GW-005`), intra-register and cross-file duplicate numbers (`GW-006`), and leftover placeholders (`GW-007`).
- **Explicit skips & citation guards**: `GW-003` ships with an empty `docKinds` list and explicitly reports under `skipped` until configured; load-time guards verify rule citations and cap severities at `warn` or `info`.
- **Web UI tool card & skill surface**: Ships a dedicated Web UI tool card (`./client`), plus the `gongwen-word-check` skill and `/gongwen` command where supported.

## Try This First After Install

> 用自带样例跑一次这项检查，告诉我发现了几条问题、分别是什么级别。

The bundled sample `samples/quickstart/input/GW-001-unsafe.json` outputs `1 issue(s) — error 0, warn 1, info 0` and `skipped: 1`.

## Install & Configure

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

Key options: `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms`, and `maxMaterialBytes`. See `docs/configuration.md` for full schemas and `docs/DETAIL.md` for extra notes.

## Security & Scope Boundaries

- **Offline & read-only**: Declares `network: false`, `writes: []`, `external: []` with zero network traffic, external model calls, or file mutations.
- **Register text only**: Checks register text fields only—not physical document layout (fonts, margins, seal placement) or punctuation standards. The 60-character limit in `GW-005` is a local default rather than a GB/T 9704-2012 requirement, and `GW-007` intentionally excludes `某` to avoid false positives on redacted titles. Findings are review aids only.
