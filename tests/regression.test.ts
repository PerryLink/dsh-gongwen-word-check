import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadRuleset } from '../src/shared/ruleset.ts'
import { parseMaterial, runCheck } from '../src/model.ts'
import type { TableCheckOptions } from '../src/shared/rows.ts'

const here = dirname(fileURLToPath(import.meta.url))
const rulesPath = join(here, '..', 'rules', 'gongwen-word-check.yaml')

async function loadPack() {
  return loadRuleset(await readFile(rulesPath, 'utf8'))
}

function runOptions(overrides: Partial<TableCheckOptions> = {}): TableCheckOptions {
  return {
    plugin: 'dsh-gongwen-word-check',
    checkedAt: '2026-12-14T00:00:00.000Z',
    disabledRules: [],
    onlyRules: [],
    ...overrides,
  }
}

async function run(material: unknown, overrides: Partial<TableCheckOptions> = {}) {
  const pack = await loadPack()
  return runCheck(parseMaterial(JSON.stringify(material), 'inline'), pack, runOptions(overrides))
}

import { localDate, normalizeChineseNumeralDate, parseWallClock } from '../src/shared/datetime.ts'

describe('regression: local calendar date', () => {
  it('uses the local calendar date for today', () => {
    const iso = new Date(2026, 9, 6, 0, 30).toISOString()
    expect(localDate(iso)).toBe('2026-10-06')
  })

  it('does not report a document dated today as a future date', async () => {
    const material = {
      rows: [{ 标题: '通知', 主送机关: '各处室', 成文日期: '2026-10-06' }],
    }
    const checkedAt = new Date(2026, 9, 6, 0, 30).toISOString()
    const report = await run(material, { checkedAt, onlyRules: ['GW-002'] })
    expect(report.issues.filter((issue) => issue.ruleId === 'GW-002')).toHaveLength(0)
  })

  it('normalizes Chinese numeral dates via helper while keeping parseWallClock strict per GB/T 9704-2012', () => {
    expect(normalizeChineseNumeralDate('二〇二六年三月十日')).toBe('2026-03-10')
    expect(normalizeChineseNumeralDate('二零二六年十二月二十五日')).toBe('2026-12-25')
    expect(normalizeChineseNumeralDate('二〇二五年十月一日')).toBe('2025-10-01')
    expect(normalizeChineseNumeralDate('二〇二六年二月三十日')).toBeUndefined()
    expect(parseWallClock('二〇二六年三月十日')).toBeUndefined()
    expect(parseWallClock('2026年11月20日 09:30')).toEqual({
      date: '2026-11-20',
      time: '09:30',
      hasTime: true,
      minutes: 570,
    })
  })
})
