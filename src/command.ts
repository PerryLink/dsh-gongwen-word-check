import type { Context } from '@deepseek-ai/cordis'
import type { CommandInvocation, CommandResult } from '@deepseek-ai/dsh-commands'
import { COMMAND_NAME } from './constants.ts'
import type { Config as ConfigShape } from './config.ts'
import { runGongwen } from './run.ts'
import { renderReportMarkdown } from './view.ts'

interface CommandOptions {
  files: string[]
  json: boolean
  sarif: boolean
}

/** Split one command line into quoted tokens. */
function tokens(raw: string): string[] {
  const out: string[] = []
  let current = ''
  let quote: '"' | "'" | undefined
  for (const char of raw.trim()) {
    if (quote !== undefined) {
      if (char === quote) quote = undefined
      else current += char
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (/\s/u.test(char)) {
      if (current !== '') {
        out.push(current)
        current = ''
      }
      continue
    }
    current += char
  }
  if (current !== '') out.push(current)
  return out
}

function parseOptions(raw: string): CommandOptions | string {
  const parts = tokens(raw)
  if (parts.length === 0) return '用法：/gongwen <台账文件路径...> [--json|--sarif]'
  let json = false
  let sarif = false
  const files: string[] = []
  for (const part of parts) {
    if (part === '--json') json = true
    else if (part === '--sarif') sarif = true
    else if (part.startsWith('--')) return `未知选项：${part}`
    else files.push(part)
  }
  if (files.length === 0) return '用法：/gongwen <台账文件路径...> [--json|--sarif]'
  if (json && sarif) return '--json 与 --sarif 只能选一个'
  return { files, json, sarif }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Register the human-only `/gongwen` command. It runs the same checker path as
 * the model tool and returns a command result; it never creates a model message.
 * @param ctx - context carrying `commands`.
 * @param config - the validated plugin configuration.
 */
export function registerGongwenCommand(ctx: Context, config: ConfigShape): (() => void) | void {
  return ctx.commands.register({
    name: COMMAND_NAME,
    description: '核对一份公文台账并显示差异清单（不经过模型）',
    input: { hint: '<台账文件路径...> [--json|--sarif]' },
    async handler(invocation: CommandInvocation): Promise<CommandResult> {
      const options = parseOptions(invocation.rawInput)
      if (typeof options === 'string') return { kind: 'error', text: options }
      try {
        const result = await runGongwen(
          ctx,
          config,
          {
            ...(options.files.length === 1
              ? { file: options.files[0] as string }
              : { files: options.files }),
            sarif: options.sarif,
          },
          { agent: invocation.agent, signal: invocation.signal },
        )
        if (options.json) return { kind: 'success', text: JSON.stringify(result.output, null, 2) }
        if (options.sarif) return { kind: 'success', text: result.output.sarif ?? '' }
        return { kind: 'success', text: renderReportMarkdown(result.report) }
      } catch (error: unknown) {
        return { kind: 'error', text: errorText(error) }
      }
    },
  })
}
