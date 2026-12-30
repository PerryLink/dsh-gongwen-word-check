import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { JsonValue } from '@deepseek-ai/dsh-util-values'
import { COMMAND_NAME, PLUGIN_NAME, TOOL_NAME } from './constants.ts'
import { registerGongwenCommand } from './command.ts'
import { Config } from './config.ts'
import type { Config as ConfigShape } from './config.ts'
import { registerGongwenSkill } from './skill.ts'
import { runGongwen } from './run.ts'
import { renderReportMarkdown, type ToolOutput } from './view.ts'

export const name = PLUGIN_NAME
export const inject = ['tools']
export { Config }
export { TOOL_NAME }
export { resolvePackageFile } from './paths.ts'
export { renderReportMarkdown } from './view.ts'
export { COMMAND_NAME }
export { REPORT_SCHEMA, toPerrylinkReportV1, renderFallbackMarkdown } from './report-v1.ts'
export type { PerrylinkReportV1, ReportV1Finding } from './report-v1.ts'

const LOCATOR_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    file: { type: 'string' },
    page: { type: 'integer' },
    para: { type: 'integer' },
    cell: { type: 'string' },
    line: { type: 'integer' },
    row: { type: 'integer' },
    column: { type: 'string' },
    table: { type: 'string' },
  },
} as const

const ISSUE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    id: { type: 'string' },
    ruleId: { type: 'string' },
    severity: { type: 'string' },
    locator: LOCATOR_SCHEMA,
    found: { type: 'string' },
    expected: { type: 'string' },
    basis: { type: 'string' },
    fix: { type: 'string' },
    engine: { type: 'string' },
    engineVersion: { type: 'string' },
  },
} as const

const OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    plugin: { type: 'string' },
    target: { type: 'string' },
    checkedAt: { type: 'string' },
    rulesetVersion: { type: 'string' },
    summary: {
      type: 'object',
      additionalProperties: false,
      properties: {
        error: { type: 'integer' },
        warn: { type: 'integer' },
        info: { type: 'integer' },
      },
    },
    issueCount: { type: 'integer' },
    skippedCount: { type: 'integer' },
    warnings: { type: 'array', items: { type: 'string' } },
    issues: { type: 'array', items: ISSUE_SCHEMA },
    skipped: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          rule: { type: 'string' },
          reason: { type: 'string' },
        },
      },
    },
    clean: { type: 'array', items: { type: 'string' } },
    execution: {
      type: 'object',
      additionalProperties: false,
      properties: {
        total: { type: 'integer' },
        executed: { type: 'integer' },
        skipped: { type: 'integer' },
        manual: { type: 'integer' },
        unsupported: { type: 'integer' },
      },
    },
    sarif: { type: 'string' },
  },
} as const

/**
 * Register the checker tool and its optional 0.3.0 integrations.
 *
 * The tool registration is returned as the plugin disposer, so hot reload
 * removes it. Skills and commands are registered through optional injections:
 * a profile without those services still activates the tool, and unloading the
 * plugin disposes the child registrations with it.
 *
 * @param ctx - plugin context, with `tools` already available.
 * @param config - validated configuration.
 */
export function apply(ctx: Context, config: ConfigShape): () => void {
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
  const fiberSignal = fiber?.signal
  if (fiber?.isDisposed || fiberSignal?.aborted) return () => {}
  ctx.inject?.(['skills'], (skillCtx) => {
    const skillFiber = (skillCtx as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
    if (skillFiber?.isDisposed || skillFiber?.signal?.aborted) return
    if (typeof skillCtx.effect === 'function') {
      skillCtx.effect(() => {
        const dispose = registerGongwenSkill(skillCtx)
        return () => dispose?.()
      }, 'gongwen.skill')
    } else {
      registerGongwenSkill(skillCtx)
    }
  })
  ctx.inject?.(['commands'], (commandCtx) => {
    const cmdFiber = (commandCtx as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
    if (cmdFiber?.isDisposed || cmdFiber?.signal?.aborted) return
    if (typeof commandCtx.effect === 'function') {
      commandCtx.effect(() => {
        const dispose = registerGongwenCommand(commandCtx, config)
        return () => dispose?.()
      }, 'gongwen.command')
    } else {
      registerGongwenCommand(commandCtx, config)
    }
  })

  return ctx.tools.register(
    defineTool({
      name: TOOL_NAME,
      description:
        '公文格式要素核对（按公开的党政机关公文格式标准核对版头与主体要素，仅提示差异，不作出定性结论）本工具只列出材料与所引条款之间的字面差异，供人工复核，不作出任何定性结论。' +
        '材料可为 JSON、YAML、CSV 或 TSV，并提供 file、files 或 material 之一；无法执行的检查会列在 skipped 中。',
      parameters: {
        file: {
          type: 'string',
          description: '材料文件路径（JSON/YAML/CSV/TSV）。相对路径按会话工作目录解析；与 files/material 三选一。',
        },
        material: { type: 'string', description: '内联材料文本（JSON/YAML/CSV/TSV）。与 file/files 三选一。' },
        files: {
          type: 'array',
          items: { type: 'string' },
          description: '多个台账文件路径；与 file/material 三选一，用于跨文件唯一性等核对。',
        },
        rulesFile: { type: 'string', description: '覆盖配置中的规则库路径（相对插件包根或绝对路径）。' },
        only: {
          type: 'array',
          items: { type: 'string' },
          description: '只执行这些规则 id；留空表示执行全部规则；未知 id 会报错。',
        },
        sarif: {
          type: 'boolean',
          description: '为程序化调用额外生成 SARIF 2.1.0 文档（放在结构化结果的 sarif 字段）。',
        },
      },
      output: {
        schema: OUTPUT_SCHEMA,
        render: (_args, value) => [
          { type: 'text', text: renderReportMarkdown(value as unknown as ToolOutput) },
        ],
        presentationMeta: (_args, value) => {
          const output = value as unknown as ToolOutput
          const args = _args as { file?: unknown; files?: unknown; material?: unknown }
          const openTarget = typeof args.file === 'string' && args.file.trim() !== ''
            && args.files === undefined && args.material === undefined
            ? output.target
            : undefined
          const meta = {
            summary: output.summary,
            issueCount: output.issueCount,
            skippedCount: output.skippedCount,
            target: output.target,
            ...(openTarget === undefined ? {} : { openTarget }),
            rulesetVersion: output.rulesetVersion,
            issues: output.issues.slice(0, 8).map((issue) => ({
              ruleId: issue.ruleId,
              severity: issue.severity,
              found: issue.found,
              expected: issue.expected,
              locator: issue.locator,
            })),
            skipped: output.skipped.slice(0, 8),
          }
          return meta as unknown as JsonValue
        },
      },
      timeoutMs: config.timeoutMs,
      isConcurrencySafe: () => true,
      async execute(args, exec) {
        const scoped = fiberSignal ? new AbortController() : undefined
        const onFiberAbort = scoped ? () => scoped.abort(fiberSignal?.reason) : undefined
        const onExecAbort = scoped ? () => scoped.abort(exec.signal.reason) : undefined
        if (scoped && fiberSignal && onFiberAbort && onExecAbort) {
          if (fiberSignal.aborted) scoped.abort(fiberSignal.reason)
          else if (exec.signal.aborted) scoped.abort(exec.signal.reason)
          else {
            fiberSignal.addEventListener('abort', onFiberAbort, { once: true })
            exec.signal.addEventListener('abort', onExecAbort, { once: true })
          }
        }
        const signal = scoped ? scoped.signal : exec.signal
        try {
          const result = await runGongwen(
            ctx,
            config,
            {
              file: args.file,
              files: args.files,
              material: args.material,
              rulesFile: args.rulesFile,
              only: args.only,
              sarif: args.sarif,
            },
            {
              agent: exec.agent,
              signal,
              remoteHost: exec.host !== undefined,
            },
          )
          return result.output
        } finally {
          if (onFiberAbort) fiberSignal?.removeEventListener('abort', onFiberAbort)
          if (onExecAbort) exec.signal.removeEventListener('abort', onExecAbort)
        }
      },
    }),
  )
}
