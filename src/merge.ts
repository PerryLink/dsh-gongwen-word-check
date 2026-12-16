/**
 * Merge per-file reports into one multi-ledger report.
 *
 * Every file is checked by the same rule pack first, so a finding keeps the
 * row and field it was found at. Merging adds the file to each locator, folds
 * skipped rules by rule id, and adds the one check that only exists when more
 * than one ledger is supplied: a `unique` rule repeated across files.
 */

import { PLUGIN_NAME } from './constants.ts'
import { formatBasis, issueId, makeReport } from './shared/report.ts'
import type { Execution, Issue, Report, Skipped } from './shared/report.ts'
import type { TableInput } from './shared/rows.ts'
import type { Rule, Ruleset } from './shared/rules.ts'

/** One file's parsed material and checked report. */
export interface FileReport {
  target: string
  table: TableInput
  report: Report
}

function checkOf(rule: Rule): Record<string, unknown> | undefined {
  const check = rule.params.check
  return typeof check === 'object' && check !== null && !Array.isArray(check)
    ? check as Record<string, unknown>
    : undefined
}

function normalisedValue(value: string): string {
  return value.replace(/[\s\u3000]/g, '')
}

function mergeSkipped(inputs: readonly FileReport[]): Skipped[] {
  const groups = new Map<string, Map<string, Set<string>>>()
  for (const input of inputs) {
    for (const entry of input.report.skipped) {
      for (const raw of entry.rule.split(',')) {
        const rule = raw.trim()
        if (rule === '') continue
        const reasons = groups.get(rule) ?? new Map<string, Set<string>>()
        const files = reasons.get(entry.reason) ?? new Set<string>()
        files.add(input.target)
        reasons.set(entry.reason, files)
        groups.set(rule, reasons)
      }
    }
  }
  const out: Skipped[] = []
  for (const [rule, reasons] of groups) {
    if (reasons.size === 1) {
      const [first] = [...reasons.entries()]
      if (first === undefined) continue
      const [reason, files] = first
      out.push({
        rule,
        reason: files.size === inputs.length ? reason : `${[...files].join('、')}：${reason}`,
      })
      continue
    }
    out.push({
      rule,
      reason: [...reasons.entries()]
        .map(([reason, files]) => `${[...files].join('、')}：${reason}`)
        .join('；'),
    })
  }
  return out
}

function mergeExecutions(inputs: readonly FileReport[]): Execution | undefined {
  let merged: Execution | undefined
  for (const input of inputs) {
    const execution = input.report.execution
    if (execution === undefined) continue
    if (merged === undefined) {
      merged = { total: 0, executed: 0, skipped: 0, manual: 0, unsupported: 0 }
    }
    merged.total += execution.total
    merged.executed += execution.executed
    merged.skipped += execution.skipped
    merged.manual += execution.manual
    merged.unsupported += execution.unsupported
  }
  return merged
}

function crossFileIssues(inputs: readonly FileReport[], ruleset: Ruleset): Issue[] {
  const issues: Issue[] = []
  for (const rule of ruleset.rules) {
    const check = checkOf(rule)
    if (check?.kind !== 'unique' || typeof check.field !== 'string') continue
    const field = check.field
    const occurrences = new Map<string, { file: string; row: number; raw: string }[]>()
    for (const input of inputs) {
      for (const row of input.table.rows) {
        const raw = row.fields[field] ?? ''
        const value = normalisedValue(raw)
        if (value === '') continue
        const list = occurrences.get(value) ?? []
        list.push({ file: input.target, row: row.row, raw })
        occurrences.set(value, list)
      }
    }
    for (const list of occurrences.values()) {
      const files = [...new Set(list.map((entry) => entry.file))]
      if (files.length < 2) continue
      const firstPerFile = files.map((file) => list.find((entry) => entry.file === file) as { file: string; row: number; raw: string })
      const anchor = firstPerFile[1] as { file: string; row: number; raw: string }
      const locator = { file: anchor.file, row: anchor.row, column: field, table: '跨文件' }
      const shown = firstPerFile
        .slice(0, 5)
        .map((entry) => `${entry.file} 第 ${entry.row} 行`)
        .join('、')
      issues.push({
        id: issueId(PLUGIN_NAME, rule.id, locator),
        ruleId: rule.id,
        severity: rule.severity,
        locator,
        found: `「${field}」的值「${anchor.raw}」在 ${files.length} 个文件中重复：${shown}${files.length > 5 ? ` 等 ${files.length} 个文件` : ''}`,
        expected: `「${field}」在全部台账中应唯一`,
        basis: formatBasis(rule.basis, rule.alsoBasis ?? []),
        ...(typeof check.fix === 'string' ? { fix: check.fix } : {}),
      })
    }
  }
  return issues
}

/**
 * Merge reports for more than one ledger.
 * @param inputs - each file's target, parsed table and checked report.
 * @param ruleset - the rule pack used for every file.
 * @param checkedAt - one ISO instant shared by every file.
 * @returns one report with file locators and cross-file unique findings.
 */
export function mergeFileReports(
  inputs: readonly FileReport[],
  ruleset: Ruleset,
  checkedAt: string,
): Report {
  const perFileIssues: Issue[] = []
  for (const input of inputs) {
    for (const issue of input.report.issues) {
      const locator = { ...issue.locator, file: input.target }
      perFileIssues.push({
        ...issue,
        id: issueId(PLUGIN_NAME, issue.ruleId, locator),
        locator,
      })
    }
  }
  const issues = [...perFileIssues, ...crossFileIssues(inputs, ruleset)]
  const skipped = mergeSkipped(inputs)
  const warnings = inputs.flatMap((input) =>
    (input.report.warnings ?? []).map((warning) => `${input.target}: ${warning}`),
  )
  const skippedIds = new Set(skipped.map((entry) => entry.rule))
  const issueIds = new Set(issues.map((issue) => issue.ruleId))
  const clean = ruleset.rules
    .map((rule) => rule.id)
    .filter((id) => !skippedIds.has(id) && !issueIds.has(id))
  const execution = mergeExecutions(inputs)
  return makeReport({
    plugin: PLUGIN_NAME,
    target: inputs.map((input) => input.target).join('、'),
    checkedAt,
    rulesetVersion: ruleset.version,
    issues,
    skipped,
    warnings,
    clean,
    ...(execution === undefined ? {} : { execution }),
    ruleset,
  })
}
