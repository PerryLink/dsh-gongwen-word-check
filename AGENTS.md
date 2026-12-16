# AGENTS.md

Standalone DeepSeek Harness checker plugin repository (`dsh-gongwen-word-check`). Development follows the
dsh-plugin-guide skill and the official plugin contract; this file records repo-local decisions.

## Layout

- `src/index.ts` — function-plugin contract (`name`/`inject`/`Config`/`apply`; no default export).
  Registers the `gongwen_word_check` tool, the optional `gongwen-word-check` skill and the
  optional `/gongwen` command.
- `src/config.ts` — Schemastery schema. Every tunable lives here; nothing is hard-coded.
- `src/model.ts` — table shape, JSON/YAML/CSV/TSV reader and the pure check core; no plugin
  context, no clock and no network, so the rule set is unit-testable without credentials.
- `src/run.ts` — shared execution path for the tool and command: rule loading, Config overrides,
  material acquisition, parsing and report assembly.
- `src/io.ts` — Session-relative reads through DSH `fs`/`workingDirectory` when available, with
  a local-filesystem fallback and a byte limit.
- `src/merge.ts` — multi-file report merge and cross-file `unique` findings.
- `src/skill.ts`, `src/command.ts` — optional 0.3.0 surfaces registered through `ctx.inject`.
- `src/view.ts` — structured canonical output, Markdown renderer and `presentationMeta`.
- `client.js` — the browser half: a keyed `tool.call.toolview` card for `gongwen_word_check`.
- `skills/gongwen-word-check/SKILL.md` — the bundled runtime skill text.
- `src/shared/` — shared kit; the rule-pack/report core is vendored under `src/shared/engine/`
  (the upstream lives in `dsh-check-pack/packages/engine`). Do not edit a vendored file without
  also fixing the source engine.
- `rules/gongwen-word-check.yaml` — the rule pack, 7 rules.
- `rules/evidence/` — the clause-verification record for every citation the pack makes.
- `tests/` — vitest; every rule has a paired compliant/violating fixture under `tests/fixtures/<RULE>/`.

## Hard rules applied here

- **The rule pack is data, not code.** Replacing `rules/*.yaml` switches the rule set without
  touching TypeScript. The pack is validated on load, not trusted.
- **No fabricated citations.** Every rule carries `document` / `number` / `clause` / `excerpt` /
  `kind` / `source`, and `excerpt` must be a **verbatim** quotation when a clause exists. The
  GB/T clauses are quoted; where no clause can be quoted (`GW-007`) the excerpt says so rather
  than paraphrasing. `kind` still reflects applicability to a register, not whether text was
  obtained.
- **Severity follows the evidence, not the wish.** `derived-from-principle` is capped at `warn`;
  `institutional-configuration` (a threshold that comes from your institution rather than a
  national standard) is capped at `info`. A test asserts this.
- **An empty issue list can never be read as "nothing is wrong".** Every check that could not run
  is reported in `skipped` with its reason, and a rule whose required list is unset reports itself
  in `skipped` rather than passing silently.
- **No adjudicating wording.** The rendered report never pronounces on compliance, liability or
  correctness; it lists differences for a human to review. A wording guard enforces this and the
  report always carries the disclaimer.
- Rule ids follow `GW-NNN`.

## Build and checks

```sh
pnpm run check && pnpm run build && pnpm pack
```

`prepublishOnly` re-runs the gate, so a release cannot ship an unbuilt or drifted tree.

## Docs

Five-language READMEs (`README.md`, `README-en.md`, `README-es.md`, `README-pt.md`,
`README-hi.md`). `README.md` (Simplified Chinese) is the source the gate reads; `check:readmes`
holds the other four to the same `## ` section count, the same install command and the same
configuration keys.

## Publishing

Push a `v<version>` tag matching `package.json`; `.github/workflows/publish.yml` re-runs the
gate and publishes to npm with trusted publishing (GitHub OIDC, no long-lived token), then
cuts a GitHub Release. For recovery of an existing tag, run the `publish` workflow manually
with its `ref` input set to that tag.

## License

Apache-2.0. Every file in this repository is covered by it.
