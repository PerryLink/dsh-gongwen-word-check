/**
 * Small, dependency-free CSV/TSV reader for register exports.
 *
 * The checker accepts the canonical JSON/YAML table and ordinary spreadsheet
 * exports. A spreadsheet export is still a ledger: the header row names the
 * columns, each following row is one document, and quoting follows RFC 4180
 * (double quotes delimit a field, a doubled quote is a literal quote, and a
 * newline inside quotes belongs to the field).
 */

import { MaterialError } from './shared/table.ts'

/** What a delimited read produced. */
export interface DelimitedTable {
  /** Header names in source order, with the BOM removed. */
  headers: string[]
  /** One object per data row, keyed by header name. */
  rows: Record<string, string>[]
  /** Non-fatal reader notes for the report. */
  warnings: string[]
}

/** Remove a leading UTF-8 BOM and return the remaining text. */
function stripBom(source: string): string {
  return source.charCodeAt(0) === 0xfeff ? source.slice(1) : source
}

/** Split one delimited document into records, honoring quoted fields. */
function readRecords(source: string, delimiter: string): string[][] {
  const records: string[][] = []
  let record: string[] = []
  let field = ''
  let quoted = false
  const text = stripBom(source)

  const pushField = (): void => {
    record.push(field)
    field = ''
  }
  const pushRecord = (): void => {
    pushField()
    records.push(record)
    record = []
  }

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"'
          index += 1
        } else {
          quoted = false
        }
      } else {
        field += char
      }
      continue
    }
    if (char === '"' && field === '') {
      quoted = true
      continue
    }
    if (char === delimiter) {
      pushField()
      continue
    }
    if (char === '\n') {
      pushRecord()
      continue
    }
    if (char === '\r') continue
    field += char
  }

  if (quoted) throw new MaterialError('CSV 存在未闭合的引号')
  if (field !== '' || record.length > 0) pushRecord()
  while (records.length > 0 && records.at(-1)?.every((cell) => cell.trim() === '')) records.pop()
  return records
}

/**
 * Parse one CSV/TSV material into header-keyed rows.
 * @param source - delimited text.
 * @param delimiter - `,` for CSV or `\t` for TSV.
 * @returns header names, rows and non-fatal notes.
 * @throws MaterialError when the document has no usable header.
 */
export function parseDelimited(source: string, delimiter: ',' | '\t'): DelimitedTable {
  const records = readRecords(source, delimiter)
  const headerRecord = records.shift()
  if (headerRecord === undefined) throw new MaterialError('材料为空')
  const headers = headerRecord.map((cell) => cell.trim())
  if (headers.length === 0 || headers.every((cell) => cell === '')) {
    throw new MaterialError('CSV/TSV 缺少表头行')
  }
  const warnings: string[] = []
  if (headers.some((cell) => cell === '')) warnings.push('CSV/TSV 表头存在空列名，空列不会参与检查')
  const repeated = headers.filter((cell, index) => cell !== '' && headers.indexOf(cell) !== index)
  if (repeated.length > 0) warnings.push(`CSV/TSV 表头存在重复列名：${[...new Set(repeated)].join('、')}`)

  const rows = records
    .filter((record) => record.some((cell) => cell.trim() !== ''))
    .map((record) => {
      const row: Record<string, string> = {}
      for (const [index, header] of headers.entries()) {
        if (header === '') continue
        const value = record[index]
        if (value !== undefined) row[header] = value.trim()
      }
      if (record.length > headers.length) {
        warnings.push(`CSV/TSV 有数据行包含 ${record.length} 列，超过表头的 ${headers.length} 列`)
      }
      return row
    })
  if (rows.length === 0) throw new MaterialError('CSV/TSV 只有表头，没有数据行')
  return { headers, rows, warnings }
}

/**
 * Detect whether a source is CSV or TSV, or leave it to the JSON/YAML reader.
 * @param source - material text.
 * @param target - display target whose extension, when present, is authoritative.
 * @returns the delimiter to use, or undefined for JSON/YAML.
 */
export function detectDelimiter(source: string, target: string): ',' | '\t' | undefined {
  const lower = target.toLowerCase()
  if (lower.endsWith('.tsv')) return '\t'
  if (lower.endsWith('.csv')) return ','
  if (lower.endsWith('.json') || lower.endsWith('.yaml') || lower.endsWith('.yml')) return undefined

  const trimmed = stripBom(source).trimStart()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return undefined
  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim() !== '')
  if (lines.length < 2) return undefined
  const first = lines[0] as string
  if (first.includes('\t')) return '\t'
  if (!first.includes(',')) return undefined
  const colon = first.indexOf(':')
  const comma = first.indexOf(',')
  return colon === -1 || comma < colon ? ',' : undefined
}
