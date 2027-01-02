# Screenshot Storyboard — `dsh-gongwen-word-check`

## Existing Verified Assets (Preserve Untouched)

- `docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png`: Web UI tool card output for `gongwen_word_check`.
- `docs/assets/quickstart.png`: Quickstart CLI/chat run output against `samples/quickstart/input/GW-001-unsafe.json`.
- `docs/assets/dsh-gongwen-word-check-flow-v5-light.svg`: Audit boundary and workflow diagram.
- `docs/assets/dsh-gongwen-word-check-detail.svg`: Detail reference illustration.

## Capture Plan for Future Refresh (1440x900, Sanitized)

1. **Hero Tool Card (`1440x900`)**: Trigger `gongwen_word_check` on `samples/quickstart/input/GW-001-unsafe.json` in DSH Web UI; show `1 issue(s) — error 0, warn 1, info 0`, `skipped: 1` (`GW-003`), and the interactive `./client` card.
2. **Cross-File Duplicate Check**: Pass two sanitized register CSVs via `files` to demonstrate `GW-006` duplicate document number detection with row/column locators.
3. **Custom `docKinds` Configuration**: Show `cordis.yml` snippet configuring `docKinds` and `maxTitleLength: 60`, followed by a clean pass where `GW-003` moves out of `skipped`.
