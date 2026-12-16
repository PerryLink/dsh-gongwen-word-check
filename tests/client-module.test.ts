import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

const React = {
  createElement(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]) {
    return { type, props: props ?? {}, children }
  },
}

async function loadClient(): Promise<Record<string, any>> {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  let module: Record<string, any> | undefined
  const window = {
    __ModuleLoader__: {
      load(definition: Record<string, any>) {
        module = definition
      },
    },
  }
  const factory = new Function('window', 'require', source) as (window: unknown, require: unknown) => void
  factory(window, (id: string) => {
    if (id === 'react') return React
    throw new Error(`unexpected require: ${id}`)
  })
  if (module === undefined) throw new Error('client module was not loaded')
  expect(module.id).toBe('dsh-gongwen-word-check')
  return module.factory((id: string) => {
    if (id === 'react') return React
    throw new Error(`unexpected require: ${id}`)
  }) as Record<string, any>
}

describe('Web client half', () => {
  it('registers a keyed tool view for the checker tool', async () => {
    const plugin = await loadClient()
    expect(plugin.inject).toEqual(['slots', 'locale'])
    let registration: Record<string, any> | undefined
    let registeredLocale: { namespace: string; dictionaries: Record<string, unknown> } | undefined
    const ctx = {
      effect(callback: () => unknown) { callback() },
      locale: {
        register(namespace: string, dictionaries: Record<string, unknown>) {
          registeredLocale = { namespace, dictionaries }
          return () => {}
        },
      },
      slots: {
        inject(_name: string, callback: () => unknown) { callback() },
        register(options: Record<string, any>, component: unknown) {
          registration = { options, component }
          return () => {}
        },
      },
    }
    plugin.apply(ctx)
    expect(registration?.options).toMatchObject({
      name: 'tool.call.toolview',
      key: 'gongwen_word_check',
      locale: 'gongwen-check',
    })
    expect(registeredLocale?.namespace).toBe('gongwen-check')
    expect(Object.keys(registeredLocale?.dictionaries ?? {})).toEqual(['zh', 'en'])
  })

  it('renders the structured summary without throwing and falls back when meta is absent', async () => {
    const plugin = await loadClient()
    let component: any
    plugin.apply({
      effect(callback: () => unknown) { callback() },
      locale: { register() { return () => {} } },
      slots: {
        inject(_name: string, callback: () => unknown) { callback() },
        register(_options: Record<string, any>, value: unknown) { component = value; return () => {} },
      },
    })
    const expanded = component({
      phase: 'result',
      toolName: 'gongwen_word_check',
      block: {
        isError: false,
        content: [{ type: 'text', text: '# dsh-gongwen-word-check 检查结果\n\n报告正文' }],
        meta: {
          summary: { error: 0, warn: 1, info: 0 },
          issueCount: 1,
          skippedCount: 1,
          issues: [{ ruleId: 'GW-001', severity: 'warn', found: '测试', expected: '要求', locator: { row: 1 } }],
          skipped: [{ rule: 'GW-003', reason: '未配置' }],
        },
      },
    })
    expect(expanded.type).toBe('details')
    expect(expanded.props['data-tool']).toBe('gongwen_word_check')
    expect(JSON.stringify(expanded)).toContain('提示 1')
    const running = component({ phase: 'preparing', toolName: 'gongwen_word_check' })
    expect(running.type).toBe('div')
    const withoutMeta = component({
      phase: 'result',
      toolName: 'gongwen_word_check',
      block: { isError: false, content: [{ type: 'text', text: '旧结果' }] },
    })
    expect(JSON.stringify(withoutMeta)).toContain('旧结果')
    const english = component({
      phase: 'result',
      toolName: 'gongwen_word_check',
      t: (key: string, params?: Record<string, unknown>) => {
        const dictionary: Record<string, string> = {
          title: 'Document register check',
          severityError: 'Error',
          severityWarn: 'Warning',
          severityInfo: 'Info',
          notRun: '{count} not run',
        }
        return (dictionary[key] ?? key).replace(/\{count\}/gu, String(params?.count ?? ''))
      },
      block: {
        isError: false,
        content: [],
        meta: {
          summary: { error: 0, warn: 1, info: 0 },
          issueCount: 0,
          skippedCount: 1,
          issues: [],
          skipped: [],
        },
      },
    })
    expect(JSON.stringify(english)).toContain('Warning 1')
    expect(JSON.stringify(english)).toContain('Document register check')
  })
})
