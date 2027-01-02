# Changelog

## [Unreleased]

## [0.3.13] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.3.12] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.3.11] - 2026-12-26

- Report output adopts `perrylink.report/v1` helpers with a privacy notice; refresh README/compatibility notes and Windows regression tests.

## [0.3.10] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.3.9] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.3.8] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.3.7] - 2026-12-20

### Fixed

- **The token fallback now leaves the release run green.** Marked the OIDC publish step `continue-on-error: true`; when OIDC fails, the guarded NPM_TOKEN fallback runs and determines the job result. Primary OIDC publishing was already used by the preceding release; no runtime code or dependency changes.

## [0.3.6] - 2026-12-20

### Fixed

- **NPM_TOKEN fallback now runs after a failed OIDC step.** Added `failure()` to the fallback condition (`if: failure() && steps.publish-oidc.outcome == 'failure'`). Primary OIDC publishing was already used by the preceding release; no runtime code or dependency changes.

## [0.3.5] - 2026-12-20

### Fixed

- **Release workflow fallback for a package without a configured npm Trusted Publisher.** OIDC publishing remains the primary path; a guarded `NPM_TOKEN` step runs only if the OIDC exchange fails (ENEEDAUTH), so tag releases can still publish with provenance. No runtime code or dependency changes.

## [0.3.4] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

## [0.3.3] - 2026-12-19

- **Trusted Publishing verification release**: 本版仅版本号/文档更新，无代码或依赖变更；用于验证 npm Trusted Publisher（OIDC）配置生效并生成 provenance。

## [0.3.2] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.3.1] - 2026-12-16

Final documentation and verification alignment after v0.3.0; no runtime or
API change.

### Fixed

- README (all five languages): align the GW-002 example with the current issue
  shape (the locator uses `column`, the new expected wording and the `basis`
  field) and remove the retired `reportJson`/`ReportView` from the current
  warnings description; the tool returns structured output and is still
  rendered to Markdown by `output.render`.
- README assets: regenerated the structure diagrams with the `2026.2` rule-pack
  badge, CSV/TSV input labels and the current structured/`SARIF` output label;
  the generator source was updated to match.
- Docs: record direct DSH tool-registry, command-service and skill-registry
  verification in the compatibility record.

## [0.3.0] - 2026-12-16

### Added

- DSH 0.3.0-rc.3 / Cordis 4.2.1 alignment; the tool now accepts CSV/TSV in addition to
  JSON/YAML, and several files can be checked in one call through `files` (unique rules are
  compared across files).
- Structured canonical tool output (issues, skipped, clean, execution, optional SARIF);
  model-facing Markdown is produced by `output.render`, and the result carries bounded
  `presentationMeta` for the dedicated Web tool card.
- Optional, effect-scoped integrations: a bundled runtime skill (`gongwen-word-check`) and a
  human-only `/gongwen` command; neither is required for the tool to load.
- A custom Web tool card (`dsh.client` / `./client`) with zh/en Client locale copy, and a
  one-image plugin detail document.
- Config-level institutional overrides: `docKinds`, `maxTitleLength`, `placeholderTerms`,
  and a configurable `maxMaterialBytes` read limit. Institutional values no longer require
  editing the packaged rule file.
- Stable error codes for expected material/ruleset/host failures and validation of unknown
  `only` rule ids.

### Changed

- Material reads prefer DSH's filesystem and session working directory services, falling back
  to Node's local filesystem when the profile has no such services; remote execution hosts are
  rejected explicitly instead of reading the wrong machine.
- The rule pack `2026.2` quotes the verified GB/T 9704-2012 clause text in `excerpt` (the
  rules remain `derived-from-principle` because the checked object is a register, not the
  document itself); `GW-001` rejects a zero-padded sequence number and `GW-002` accepts the
  standard `2026年3月5日` notation.
- Material reader warnings now report unrecognised columns; the five-language READMEs,
  compatibility document, AGENTS layout and troubleshooting text were refreshed for the
  current Host/version and the new surface.

## [0.2.23] - 2026-12-15

### Fixed

- Audit follow-ups and release metadata refresh; DSH 0.3.x compatibility documentation alignment.

## [0.2.22] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool result is this plugin's genuine `gongwen_word_check` output (1 warn, 1 check skipped). `capture.json` and `screenshots.json` record the capture as `real: true` together with the session fixture, generation command, selectors and assertions. Generated banner/flow/demo images stay in docs/assets. No code/API change.

## [0.2.21] - 2026-12-13

### Changed

- README: add an explicit boundary section (`## 它不做什么` / `## What it does not do` / `## Lo que no hace` / `## O que ele não faz` / `## यह क्या नहीं करता`) in all five languages — no compliance/legal/audit verdict, no network access or model calls, source material stays read-only, rules cover only the clauses declared in the pack with unexecuted checks reported in `skipped`, and JSON/YAML-only input without OCR. No code/API change.

## [0.2.20] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.2.19] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.2.18] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.17] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.16] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.15] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.2.14] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.10] - 2026-10-18

### Changed

- Move `tsdown` and `typescript` from runtime dependencies to devDependencies; a published checker no longer pulls a build chain into the profile. Same rollout as the 0.2.11 pilot.

## [0.2.9] - 2026-10-18

### Fixed

- The rule-pack header said every `excerpt` was not a quotation, while the gate checks 3 verbatim segments and the file lists full-text verification; it now states the real rule.

## [0.2.8] - 2026-10-18

### Changed

- Move the Install section to the first screen in all five READMEs.

## [0.2.7] - 2026-10-18

### Changed

- Add a 1280×720 hero and a 960×540, 4-second terminal GIF rendered from the checker’s own output; `screenshots.json` is an object array and `capture.json` records the storyboard.

## 0.2.6 - 2026-10-18

- Fix: a rule that executed and found no difference is no longer placed in `skipped`. The report view labels only genuinely unexecuted rules as “未执行的检查”; `skippedCount` no longer counts executed-clean rules.


## 0.2.5 - 2026-10-17

- Compatibility: declare `engines.dsh` `>=0.2.1-0 <0.3.0`; move `@deepseek-ai/dsh-*` devDependencies to `0.2.1-rc.2`; add `@deepseek-ai/dsh-working-directory`.
- Docs: the compatibility table no longer claims `engines.dsh` is undeclared; drop the retired `both` tool mode.


## 0.2.4

- Add a demo card to the README: one terminal shot of this plugin's real output
  over its own test fixture, plus the DSH Market badge.

  The card is generated by running this repository's check core over a committed
  fixture and rendering the report it returned, so the findings, rule ids, cited
  documents and "not obtained" notes are the plugin's own output rather than an
  artist's impression. In a family whose claim is that it never fabricates a
  citation, a hand-drawn screenshot would undercut the thing being demonstrated.

  Added to all five READMEs together, which `check:readmes` requires.


## 0.2.3

- Rework the README first screen. The H1 now names what the plugin checks rather
  than repeating the package name, and a question-and-answer table and a standards
  table come before the boundary paragraph.

  The substance is unchanged and the boundary paragraph is verbatim: in a
  compliance tool that paragraph is what stops a wrong "pass" being read as
  approval, so it moved rather than shrank. What changed is the order - a reader
  or an extractor previously met eleven badges, an install command and a
  disclaimer before learning what the plugin does. The Q&A rows are derived from
  each plugin's own rules and the standards table from the rule pack's
  `document`/`number` fields, so no answer and no standard is hand-typed.

  All five languages were restructured together; `check:readmes` holds them to the
  same section count, install command and configuration keys.

## 0.2.2

- Ship `CHANGELOG.md` and `SECURITY.md` inside the package. `files` is an
  allowlist and neither was on it, so no release note had ever reached anyone
  who installed this package, and npm had no changelog section to show.
## 0.2.1

- Citation pass: every `excerpt` was checked against this repository's own
  `rules/evidence/` record, and the record was completed for the clauses the
  rules quote.
- GW-003 presented an abridged 第八条 as a quotation, dropping the scope note of fourteen document types without a mark; it now uses a declared elision.
- Adds `rules/citations-baseline.json`, which the `check:citations` gate reads:
  it lists any excerpt not yet traceable to the evidence, and that list can
  only shrink.
## 0.2.0

- Release infrastructure brought to the family standard: `verify:self-contained`,
  `check:lockfile`, `check:readmes` and `check:citations` gates, a `prepublishOnly` that
  re-runs the whole chain, SECURITY.md, dependabot, and the OpenSSF Scorecard workflow.
- `check:citations` enforces the rule this pack's own header states: every `excerpt`
  must be a verbatim quotation, findable in `rules/evidence/`. Rules that are not
  traceable yet are listed in `rules/citations-baseline.json`, and that file can only
  shrink - anything new has to be sourced before it can land.
- The README install command now names the published package instead of a local tarball.
- Five-language READMEs hold the same section count and the same configuration keys.
- Rule pack: 7 rules across GW-001..GW-007.
- Licensed Apache-2.0.
