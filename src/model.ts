/**
 * dsh-gongwen-word-check — table shape and material contract.
 *
 * The plugin is data-only: this file declares which columns the material may use
 * and how they map onto canonical field names; the shared kit supplies the reader
 * and the check engine, and the rule pack declares every check. Adding a check
 * that fits an existing kind is a rule-pack edit, not a code change.
 */

import { detectDelimiter, parseDelimited } from './csv.ts'
import { canonicaliseRow, parseTable, type TableSpec } from './shared/table.ts'
import { runTableCheck, type TableCheckOptions, type TableInput } from './shared/rows.ts'
import type { Report, Execution } from './shared/report.ts'
import type { Ruleset } from './shared/rules.ts'

/** Tool id exposed to the model, and the row id in `cordis.patch.yml`. */
export const TOOL_NAME = 'gongwen_word_check'

/** The register's column aliases, declared once so both the spec and the guard see them. */
const COLUMNS = {
  docNo: ['发文字号', '文号', '文件编号', 'docNo'],
  title: ['标题', '公文标题', '文件标题', 'title'],
  docKind: ['文种', '公文种类', '文件种类', 'docKind'],
  issuer: ['发文机关', '制发机关', '发文单位', 'issuer'],
  signedAt: ['成文日期', '签发日期', '发文日期', 'signedAt'],
  recipient: ['主送机关', '主送单位', '受文机关', 'recipient'],
  cc: ['抄送机关', '抄送单位', 'cc'],
  drafter: ['拟稿人', '起草人', '承办人', 'drafter'],
  securityLevel: ['密级', '秘密等级', 'securityLevel'],
  urgent: ['紧急程度', '缓急程度', 'urgent'],
  note: ['备注', '说明', 'note', 'remark'],
} as const

/** How the material declares its table. */
export const SPEC: TableSpec = {
  rowKeys: ['rows', 'documents', 'items', '文书'],
  columns: COLUMNS,
  header: {
  issuer: ['issuer', '发文机关', '制发机关'],
  year: ['year', '年度'],
  checkedAt: ['checkedAt', '核对日期'],
  },
}

/** Fields the material must carry somewhere for the reader to accept it. */
export const REQUIRE_ANY_OF = [
  '发文字号',
  'docNo',
  '标题',
  'title',
  '文种',
  'docKind',
]

/** Comparison key for a column name, matching the shared reader's rule. */
function normaliseName(value: string): string {
  return value.toLowerCase().replace(/[\s\u3000_-]/g, '')
}

/** Column names the reader understands; anything else is reported as a warning. */
function knownColumnNames(): ReadonlySet<string> {
  const names = [
    ...Object.values(SPEC.columns).flat(),
    ...Object.values(SPEC.header ?? {}).flat(),
    ...(SPEC.rowNumberColumns ?? ['row', '序号', '行号']),
  ]
  return new Set(names.map(normaliseName))
}

const KNOWN_COLUMNS = knownColumnNames()

/** Add warnings for extra columns that will not participate in any check. */
function addReaderWarnings(table: TableInput): void {
  const unknown = table.columns.filter((column) => !KNOWN_COLUMNS.has(normaliseName(column)))
  if (unknown.length > 0) {
    table.warnings.push(`未识别的列名：${unknown.join('、')}（不会参与检查）`)
  }
}

/**
 * Parse the material and attach its canonical field names.
 * The canonical form is JSON or YAML; a CSV/TSV export is accepted when the
 * target extension or the first two lines make the delimiter unambiguous.
 * @param source - JSON, YAML, CSV or TSV text.
 * @param target - description of where the material came from.
 * @returns the normalized table, with each row's aliases resolved to field names.
 */
export function parseMaterial(source: string, target: string): TableInput {
  const delimiter = detectDelimiter(source, target)
  let table: TableInput
  let readerWarnings: string[] = []
  if (delimiter === undefined) {
    table = parseTable(source, target, {
      ...SPEC,
      ...(REQUIRE_ANY_OF === undefined ? {} : { requireAnyOf: REQUIRE_ANY_OF }),
    })
  } else {
    const parsed = parseDelimited(source, delimiter)
    readerWarnings = parsed.warnings
    table = parseTable(JSON.stringify({ rows: parsed.rows }), target, {
      ...SPEC,
      ...(REQUIRE_ANY_OF === undefined ? {} : { requireAnyOf: REQUIRE_ANY_OF }),
    })
  }
  table.warnings.push(...readerWarnings)
  for (const row of table.rows) canonicaliseRow(row, SPEC)
  addReaderWarnings(table)
  return table
}

/** Count rules that actually ran, and those that ran without a difference. */
function withExecution(report: Report, ruleset: Ruleset): Report {
  const declared = ruleset.rules.map((rule) => rule.id)
  const cross = (ruleset.crossRules ?? []).map((rule) => rule.id)
  const skipped = new Set<string>()
  for (const entry of report.skipped) {
    for (const id of entry.rule.split(',')) {
      const ruleId = id.trim()
      if (ruleId !== '') skipped.add(ruleId)
    }
  }
  const executed = declared.filter((id) => !skipped.has(id))
  const issueRules = new Set(report.issues.map((issue) => issue.ruleId))
  const clean = executed.filter((id) => !issueRules.has(id))
  const execution: Execution = {
    total: declared.length + cross.length,
    executed: executed.length,
    skipped: declared.filter((id) => skipped.has(id)).length,
    manual: 0,
    unsupported: cross.length,
  }
  return { ...report, clean, execution }
}

/**
 * Run the rule pack against the material.
 * @param input - normalized table.
 * @param ruleset - validated rule pack.
 * @param options - plugin identity, clock value, rule selection and overrides.
 * @returns the report.
 */
export function runCheck(input: TableInput, ruleset: Ruleset, options: TableCheckOptions) {
  return withExecution(runTableCheck(input, ruleset, options), ruleset)
}

export type { TableCheckOptions, TableInput }
