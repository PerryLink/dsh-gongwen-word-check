# Troubleshooting `dsh-gongwen-word-check`

## The package is not found or refuses to install

- This checker targets DSH `>=0.2.1-0 <0.5.0-0` and Node `>=24.9.0 <25 || >=26.13.1`; the
  DSH 0.3.0 line runs on Node 24.22.3 or newer.
- Install it through the profile closure: `dsh plugin --profile <name> add dsh-gongwen-word-check`.
- If npm reports a peer conflict, check the host line first; do not force-install an older DSH core.

## It installs, but I see no findings

- The checker only reports what it can decide from the document you pass to its tool.
- Confirm the tool ran and returned a result; an empty result is not the same as a skipped run.
- Check the document's required columns/fields against the checker's README table. Missing input is usually reported as `skipped`, not as a guessed finding.

## A finding's basis says no clause is available

- The rule pack follows a citation gate: it never invents clause text. A rule whose basis is
  not a directly applicable clause keeps `derived-from-principle` and stays at `warn`/`info`.
- When the exact text is unavailable, or the rule is a register-completeness check with no
  clause (for example `GW-007`), the finding says so in its `excerpt`.
- Treat that as a verification gap, not as proof that the document is compliant.

## Everything is `warn` or `info`

- By design, this checker does not make a legal, medical, customs, or safety determination.
- It reports differences and gaps; a human owner decides what to do with them.

## Reporting a bug

Open an issue at `https://github.com/PerryLink/dsh-gongwen-word-check/issues` with:

- the checker version and DSH host version;
- the command or tool call you used;
- a minimal, redacted input and the actual vs expected result.

Never paste credentials, tokens, personal data, or sealed evidence bytes into an issue.
