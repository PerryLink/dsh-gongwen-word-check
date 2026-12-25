/**
 * Zero-runtime `perrylink.report/v1` adapter for `dsh-gongwen-word-check`.
 * Keeps 0 runtime dependency on any shared renderer; host `ctx.reportRender`
 * can consume the returned JSON directly, or callers can use the zero-dep
 * `renderFallbackMarkdown()` helper.
 */

export const REPORT_SCHEMA = 'perrylink.report/v1' as const

export interface ReportV1Finding {
  rule_id: string
  severity: 'error' | 'warn' | 'info'
  message: string
  basis_kind?: 'direct' | 'derived'
  location?: string
}

export interface PerrylinkReportV1 {
  schema: typeof REPORT_SCHEMA
  plugin: 'dsh-gongwen-word-check'
  target: string
  generated_at: string
  verdict: 'PASS' | 'FAIL' | 'INCOMPLETE'
  checks_run: number
  skipped: number
  findings: ReportV1Finding[]
}

export function toPerrylinkReportV1(input: {
  target: string
  checkedAt?: string
  checksRun: number
  skippedCount?: number
  issues?: ReadonlyArray<{
    ruleId?: string
    id?: string
    severity?: string
    found?: string
    expected?: string
    basis?: string
  }>
}): PerrylinkReportV1 {
  const skipped = Math.max(0, input.skippedCount ?? 0)
  const checksRun = Math.max(0, input.checksRun)
  const findings: ReportV1Finding[] = (input.issues ?? []).map((item) => ({
    rule_id: item.ruleId ?? item.id ?? 'GONGWEN',
    severity: item.severity === 'error' ? 'error' : item.severity === 'info' ? 'info' : 'warn',
    message: [item.found, item.expected].filter(Boolean).join(' -> ') || 'Format discrepancy detected',
    basis_kind: item.basis ? 'direct' : 'derived',
  }))
  const hasError = findings.some((f) => f.severity === 'error')
  const verdict: PerrylinkReportV1['verdict'] =
    hasError ? 'FAIL' : skipped > 0 || checksRun === 0 ? 'INCOMPLETE' : 'PASS'
  return {
    schema: REPORT_SCHEMA,
    plugin: 'dsh-gongwen-word-check',
    target: input.target,
    generated_at: input.checkedAt ?? new Date().toISOString(),
    verdict,
    checks_run: checksRun,
    skipped,
    findings,
  }
}

export function renderFallbackMarkdown(report: PerrylinkReportV1): string {
  const lines = [
    `# ${report.plugin} (${report.verdict})`,
    `- Target: ${report.target}`,
    `- Checks run: ${report.checks_run} | Skipped: ${report.skipped} | Findings: ${report.findings.length}`,
  ]
  for (const f of report.findings) {
    lines.push(`- [${f.severity.toUpperCase()}] \`${f.rule_id}\`: ${f.message}`)
  }
  return lines.join('\n')
}
