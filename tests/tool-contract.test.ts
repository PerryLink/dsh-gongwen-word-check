import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import { validateJsonSchemaValue } from '@deepseek-ai/dsh-tools'
import { apply, Config, TOOL_NAME } from '../src/index.ts'
import type { Config as ConfigShape } from '../src/config.ts'
import { parseMaterial, runCheck } from '../src/model.ts'
import { runGongwen } from '../src/run.ts'
import { parseWallClock } from '../src/shared/datetime.ts'
import { loadRuleset } from '../src/shared/ruleset.ts'

const signal = new AbortController().signal
const MATERIAL = JSON.stringify({
  rows: [{ 发文字号: '某政发〔2026〕15号', 标题: '某某机关关于印发某某管理办法的通知' }],
})
const BAD_MATERIAL = JSON.stringify({
  rows: [{ 发文字号: '某政发[2026]15号', 标题: '标题' }],
})

function makeConfig(partial: Record<string, unknown> = {}): ConfigShape {
  return (Config as unknown as (value: unknown) => ConfigShape)(partial)
}

function captureTool(config: ConfigShape = makeConfig()): {
  tool: Record<string, any>
  config: ConfigShape
  disposer: () => void
} {
  let tool: Record<string, any> | undefined
  const ctx = {
    tools: {
      register(definition: Record<string, any>) {
        tool = definition
        return () => {}
      },
    },
  } as unknown as Context
  const disposer = apply(ctx, config)
  if (tool === undefined) throw new Error('tool was not registered')
  return { tool, config, disposer }
}

function exec(extra: Record<string, unknown> = {}): any {
  return { signal, ...extra }
}

describe('canonical tool contract', () => {
  it('declares the structured output schema and renders Markdown from it', async () => {
    const { tool } = captureTool()
    const output = await tool.execute({ material: BAD_MATERIAL }, exec())
    expect(validateJsonSchemaValue(tool.output.schema, output)).toEqual([])
    expect(output.issueCount).toBeGreaterThan(0)
    expect(output.reportJson).toBeUndefined()
    expect(output.markdown).toBeUndefined()
    expect(Array.isArray(output.issues)).toBe(true)
    expect(Array.isArray(output.skipped)).toBe(true)
    expect(output.execution).toMatchObject({ total: 7 })
    const rendered = tool.output.render({}, output)
    expect(rendered[0]?.type).toBe('text')
    expect(rendered[0]?.text).toContain('# dsh-gongwen-word-check 检查结果')
    expect(rendered[0]?.text).toContain('未执行的检查')
    expect(rendered[0]?.text).toContain('免责声明')
    const meta = tool.output.presentationMeta({}, output)
    expect(meta).toMatchObject({ issueCount: output.issueCount, skippedCount: output.skippedCount })
    expect(Array.isArray(meta.issues)).toBe(true)
  })

  it('accepts a SARIF request without changing the default output', async () => {
    const { tool } = captureTool()
    const plain = await tool.execute({ material: BAD_MATERIAL }, exec())
    expect(plain.sarif).toBeUndefined()
    const withSarif = await tool.execute({ material: BAD_MATERIAL, sarif: true }, exec())
    expect(validateJsonSchemaValue(tool.output.schema, withSarif)).toEqual([])
    expect(withSarif.sarif).toContain('"version": "2.1.0"')
  })

  it('rejects file and material together, and unknown rule ids', async () => {
    const { tool } = captureTool()
    await expect(tool.execute({ file: '/tmp/ledger.json', material: MATERIAL }, exec()))
      .rejects.toThrow(/mutually exclusive/)
    await expect(tool.execute({ material: MATERIAL, only: ['GW-999'] }, exec()))
      .rejects.toThrow(/unknown rule id/)
  })

  it('rejects a target bound to a remote execution host', async () => {
    const { tool } = captureTool()
    await expect(tool.execute({ material: MATERIAL }, exec({ host: { id: 'remote', cwd: '/srv' } })))
      .rejects.toThrow(/远程执行主机/)
  })

  it('uses the Session working directory and DSH filesystem when available', async () => {
    const calls: string[] = []
    const fs = {
      async resolve(path: string, options: { cwd?: string } = {}) {
        calls.push(`resolve:${path}:${options.cwd ?? ''}`)
        return { targetKey: 'target', displayPath: `${options.cwd ?? ''}/${path}` }
      },
      async stat() {
        return { version: 'v1', type: 'file' as const, size: MATERIAL.length }
      },
      async readText() {
        calls.push('read')
        return MATERIAL
      },
    }
    const workingDirectory = {
      async ensure() {
        calls.push('ensure')
        return '/session'
      },
    }
    const config = makeConfig()
    let tool: Record<string, any> | undefined
    const ctx = {
      get(name: string) {
        if (name === 'fs') return fs
        if (name === 'workingDirectory') return workingDirectory
        return undefined
      },
      tools: { register(definition: Record<string, any>) { tool = definition; return () => {} } },
    } as unknown as Context
    apply(ctx, config)
    if (tool === undefined) throw new Error('tool was not registered')
    const output = await tool.execute({ file: 'ledger.json' }, exec({ agent: {} }))
    expect(output.target).toBe('/session/ledger.json')
    expect(calls).toEqual(['ensure', 'resolve:ledger.json:/session', 'read'])
  })

  it('enforces the material size cap', async () => {
    const { tool } = captureTool(makeConfig({ maxMaterialBytes: 1 }))
    await expect(tool.execute({ material: MATERIAL }, exec())).rejects.toThrow(/材料过大/)
  })

  it('checks several ledgers together and reports cross-file unique duplicates', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'gongwen-multi-'))
    try {
      const first = join(dir, 'a.csv')
      const second = join(dir, 'b.csv')
      const row = '发文字号,标题\n某政发〔2026〕15号,某某机关关于印发某某管理办法的通知\n'
      await writeFile(first, row, 'utf8')
      await writeFile(second, row, 'utf8')
      const result = await runGongwen(
        {} as Context,
        makeConfig(),
        { files: [first, second] },
        { signal },
      )
      expect(result.output.target).toContain(first)
      expect(result.output.target).toContain(second)
      const cross = result.output.issues.find((issue) =>
        issue.ruleId === 'GW-006' && issue.locator.table === '跨文件')
      expect(cross).toBeDefined()
      expect(cross?.locator.file).toBe(second)
      expect(result.output.execution?.total).toBe(14)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('shared execution path and config', () => {
  it('maps institutional Config values onto rule-pack overrides', async () => {
    const ctx = {} as Context
    const config = makeConfig({
      docKinds: ['通知'],
      maxTitleLength: 5,
      placeholderTerms: ['占位'],
    })
    const result = await runGongwen(
      ctx,
      config,
      {
        material: JSON.stringify({
          rows: [{ 发文字号: '某政发〔2026〕15号', 标题: '占位标题占位标题', 文种: '批复' }],
        }),
      },
      { signal },
    )
    const ruleIds = result.output.issues.map((issue) => issue.ruleId)
    expect(ruleIds).toContain('GW-003')
    expect(ruleIds).toContain('GW-005')
    expect(ruleIds).toContain('GW-007')
  })

  it('counts executed, skipped and clean rules', async () => {
    const ruleset = await loadRuleset(await readFile(new URL('../rules/gongwen-word-check.yaml', import.meta.url), 'utf8'))
    const report = runCheck(parseMaterial(MATERIAL, 'inline'), ruleset, {
      plugin: 'dsh-gongwen-word-check',
      checkedAt: '2026-12-16T00:00:00.000Z',
      disabledRules: [],
      onlyRules: ['GW-001'],
    })
    expect(report.execution).toEqual({ total: 7, executed: 1, skipped: 6, manual: 0, unsupported: 0 })
    expect(report.clean).toEqual(['GW-001'])
  })

  it('keeps the optional integrations wired without requiring their services', async () => {
    const registered: { skills: unknown[]; commands: unknown[] } = { skills: [], commands: [] }
    const child = {
      skills: {
        register(definition: unknown) {
          registered.skills.push(definition)
          return () => {}
        },
      },
      commands: {
        register(definition: unknown) {
          registered.commands.push(definition)
          return () => {}
        },
      },
    } as unknown as Context
    const ctx = {
      inject(names: readonly string[], callback: (scope: Context) => void) {
        callback(child)
      },
      tools: { register() { return () => {} } },
    } as unknown as Context
    apply(ctx, makeConfig())
    expect(registered.skills).toHaveLength(1)
    expect(registered.commands).toHaveLength(1)
    expect(registered.skills[0]).toMatchObject({ name: 'gongwen-word-check' })
    expect(registered.commands[0]).toMatchObject({ name: 'gongwen' })
  })

  it('accepts CSV/TSV material and reports unknown columns', () => {
    const csv = parseMaterial(
      '发文字号,标题,未知列\n某政发〔2026〕15号,某某机关关于印发某某管理办法的通知,值\n',
      'ledger.csv',
    )
    expect(csv.rows[0]?.fields.docNo).toBe('某政发〔2026〕15号')
    expect(csv.warnings.some((warning) => warning.includes('未识别'))).toBe(true)
    const inline = parseMaterial('发文字号,标题\n某政发〔2026〕15号,通知\n', '(内联材料)')
    expect(inline.rows[0]?.fields.title).toBe('通知')
  })

  it('accepts the standard Chinese date notation', () => {
    expect(parseWallClock('2026年3月5日')).toEqual({
      date: '2026-03-05',
      time: '00:00',
      hasTime: false,
      minutes: 0,
    })
  })

  it('tightens GW-001 against a zero-padded sequence number', async () => {
    const ctx = {} as Context
    const result = await runGongwen(
      ctx,
      makeConfig(),
      {
        material: JSON.stringify({
          rows: [{ 发文字号: '某政发〔2026〕015号' }],
        }),
      },
      { signal },
    )
    expect(result.output.issues.some((issue) => issue.ruleId === 'GW-001')).toBe(true)
  })

  it('can run a command against a temporary ledger file', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'gongwen-'))
    try {
      const path = join(dir, 'ledger.csv')
      await writeFile(path, '发文字号,标题\n某政发〔2026〕15号,某某机关关于印发某某管理办法的通知\n', 'utf8')
      let definition: any
      const child = {
        commands: { register(value: unknown) { definition = value; return () => {} } },
      } as unknown as Context
      const ctx = {
        inject(names: readonly string[], callback: (scope: Context) => void) {
          if (names.includes('commands')) {
            callback(child)
          }
        },
        tools: { register() { return () => {} } },
      } as unknown as Context
      apply(ctx, makeConfig())
      const result = await definition.handler({
        rawInput: path,
        signal,
        attachments: [],
        agent: undefined,
        commandId: 'cmd-1',
      } as never)
      expect(result.kind).toBe('success')
      expect(result.text).toContain('# dsh-gongwen-word-check 检查结果')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
