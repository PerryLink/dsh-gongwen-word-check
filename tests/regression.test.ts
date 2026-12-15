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

import { localDate } from '../src/shared/datetime.ts'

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
})
