# Compatibility

Declared compatibility for this plugin, quoted verbatim from `package.json`.
This file keeps no separate version matrix of its own.

## Host (`@deepseek-ai/dsh`) and Node

- `engines.dsh`: `>=0.2.1-0 <0.4.0-0`
- `engines.node`: `^22.19.0 || >=24.0.0`
- `peerDependencies` for DSH packages:
  - `@deepseek-ai/dsh-tools` and `@deepseek-ai/dsh-error`: `>=0.2.1-0 <0.4.0-0`
- Other peers (not DSH releases): `@deepseek-ai/cordis` `^4.0.2`,
  `@deepseek-ai/schemastery` `^3.18.2`

The DSH 0.3.0 line itself runs on Node `^24.22.3 || >=26.13.1`; the wider Node
range here exists for the older host lines still admitted by `engines.dsh`.

## Client / host shape

- `dsh.client`: `platform: "web"`,
  `inject: ["@deepseek-ai/dsh-client-locale", "@deepseek-ai/dsh-client-ui-tool"]`,
  with the `./client` export. The browser module registers its zh/en card copy
  through the Client locale service and a keyed `tool.call.toolview` card for
  `gongwen_word_check`.
- The runtime skill (`gongwen-word-check`) and `/gongwen` command are optional,
  effect-scoped registrations through `ctx.inject`. A profile without those
  services still loads the tool.
- `meta.detail` points at `docs/DETAIL.md` (en) and `docs/DETAIL.zh.md` (zh);
  each document is one local SVG feature image.

## Upgrade policy

- Minor follows the host: this plugin minor tracks the DSH minor line it targets.
- Patch = fixes: patch releases fix bugs/docs and never change the declared host ranges.
- Widening or narrowing a host range ships as a plugin minor.

## Verification

Verified in this pass:

- `pnpm run check` — typecheck, 54 tests, client syntax, citation baseline,
  README sync, self-contained dependency check, lockfile drift check.
- `pnpm run build`; `pnpm pack` file-list inspection.
- Isolated profile install against the DSH source checkout at `0.3.0-rc.3`:
  `dsh plugin --profile gw3 add <repo>`, `--dump-config` shows the plugin row,
  and `--dump-config-schema` imports the module and projects its Config schema.
  The schema command still exited 1 on an unrelated profile warning
  (`config/skillsUrls/items`), which does not involve this plugin.
- A direct DSH `0.3.0-rc.3` tool-registry dispatch (the registry composition,
  not a model step) ran `gongwen_word_check` against the built plugin. The
  returned `value` was the registered canonical output and the `meta` carried
  `presentationMeta` (`summary`, counts, issues and skipped entries).
- The real DSH `commands` service registered and executed
  `/gongwen <csv-file>` with a minimal Agent/Session stub: the handler returned
  `success`, wrote the report, and emitted `command/run` and `command/done`.
- The real DSH `skills` registry registered `gongwen-word-check` and resolved
  its bundled content and resource base.
- The client factory is exercised in Node by `tests/client-module.test.ts`;
  the feature SVG was rendered outside the host to check light/dark contrast.

Not verified in this pass:

- No full model-driven Agent turn (with an LLM) ran the tool.
- No browser rendering of the custom Web card and plugin detail page; no new
  screenshot was captured. The README screenshot is the host's generic card
  captured on `0.3.0-rc.1`, before the dedicated card existed.
- No CI matrix tests every release admitted by the declared ranges.
- No 0.2.x host run in this pass.

## npm release status

`0.3.1` is not yet live on the npm registry (latest there is `0.2.15`). The
repository's long-lived npm token was rejected (the registry returned `E404`
on publish), and the GitHub OIDC publish attempt returned `ENEEDAUTH`, so the
package still needs either a valid publish credential or a trusted publisher
configured for this repository. The `v0.3.1` tag, GitHub source archive and
`pnpm pack` tarball are available without the npm channel.

## Known limitations

- The capture and detail-page rendering checks remain manual/browser-dependent.
- Remote execution hosts are refused by design; material reads are local-workspace
  or DSH `fs` reads only.
