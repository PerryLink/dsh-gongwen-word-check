/**
 * Shared execution path for the model tool and the human `/gongwen` command.
 *
 * Reading, parsing, rule selection and report construction live here once; the
 * two callers differ only in how they receive input and how they present the
 * result.
 */

import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import { ToolArgsError } from '@deepseek-ai/dsh-tools'
import { PLUGIN_NAME } from './constants.ts'
import type { Config as ConfigShape } from './config.ts'
import { ERROR_CODES, GongwenError } from './errors.ts'
import { readMaterial } from './io.ts'
import { mergeFileReports, type FileReport } from './merge.ts'
import { parseMaterial, runCheck } from './model.ts'
import { resolvePackageFile } from './paths.ts'
import { loadRulesetFile } from './shared/memo.ts'
import { renderSarif } from './shared/report.ts'
import type { Report } from './shared/report.ts'
import type { TableInput } from './shared/rows.ts'
import type { Ruleset } from './shared/rules.ts'
import { buildOutput, type ToolOutput } from './view.ts'

/** Input accepted by the shared checker path. */
export interface GongwenRequest {
  /** Material file, relative to the Session directory or absolute. */
  file?: string | undefined
  /** Several material files checked together; cross-file unique rules run on the union. */
  files?: readonly string[] | undefined
  /** Inline JSON/YAML/CSV/TSV material. */
  material?: string | undefined
  /** Optional rule-pack override. */
  rulesFile?: string | undefined
  /** Optional rule-id allow-list. */
  only?: readonly string[] | undefined
  /** Also produce a SARIF 2.1.0 document. */
  sarif?: boolean | undefined
}

/** Execution identity needed for Session-relative reads and cancellation. */
export interface GongwenContext {
  agent?: Agent | undefined
  signal: AbortSignal
  /** True when the caller targets a non-local execution host. */
  remoteHost?: boolean | undefined
}

/** Result of one checker run. */
export interface GongwenResult {
  output: ToolOutput
  report: Report
  ruleset: Ruleset
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function validateSource(request: GongwenRequest): void {
  const file = request.file !== undefined && request.file.trim() !== ''
  const files = request.files !== undefined && request.files.some((entry) => entry.trim() !== '')
  const material = request.material !== undefined && request.material.trim() !== ''
  if (request.files !== undefined && !files) {
    throw new ToolArgsError(['files must contain at least one non-empty path'])
  }
  const selected = [file, files, material].filter(Boolean).length
  if (selected > 1) {
    throw new ToolArgsError(['file, files and material are mutually exclusive; provide exactly one'])
  }
  if (selected === 0) {
    throw new ToolArgsError(['provide one of file, files or material'])
  }
}

function validatedOnly(only: readonly string[] | undefined, ruleset: Ruleset): string[] {
  const selected = (only ?? []).map((id) => id.trim()).filter((id) => id !== '')
  if (selected.length === 0) return []
  const known = new Set([...ruleset.rules, ...(ruleset.crossRules ?? [])].map((rule) => rule.id))
  const unknown = selected.filter((id) => !known.has(id))
  if (unknown.length > 0) {
    throw new ToolArgsError([`unknown rule id(s): ${unknown.join(', ')}`])
  }
  return selected
}

function buildOverrides(config: ConfigShape): Record<string, Record<string, unknown>> {
  const overrides: Record<string, Record<string, unknown>> = {}
  if (config.docKinds.length > 0) overrides['GW-003'] = { values: config.docKinds }
  if (config.maxTitleLength > 0) overrides['GW-005'] = { maxLength: config.maxTitleLength }
  if (config.placeholderTerms.length > 0) overrides['GW-007'] = { terms: config.placeholderTerms }
  return overrides
}

function safeMaxBytes(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 20 * 1024 * 1024
}

/**
 * Run the checker once against one material.
 * @param ctx - plugin context for optional filesystem/working-directory services.
 * @param config - the validated plugin configuration.
 * @param request - source, rule selection and output options.
 * @param execution - agent, cancellation and host information.
 * @returns the structured output, report and validated rule pack.
 */
export async function runGongwen(
  ctx: Context,
  config: ConfigShape,
  request: GongwenRequest,
  execution: GongwenContext,
): Promise<GongwenResult> {
  validateSource(request)
  const relativeRules = request.rulesFile !== undefined && request.rulesFile.trim() !== ''
    ? request.rulesFile
    : config.rulesFile
  let ruleset: Ruleset
  try {
    ruleset = await loadRulesetFile(resolvePackageFile(relativeRules))
  } catch (error: unknown) {
    throw new GongwenError(`规则库无法加载：${messageOf(error)}`, ERROR_CODES.rulesetInvalid, { cause: error })
  }

  const only = validatedOnly(
    request.only !== undefined && request.only.length > 0 ? request.only : config.onlyRules,
    ruleset,
  )
  const overrides = buildOverrides(config)
  const checkedAt = new Date().toISOString()
  const options = {
    plugin: PLUGIN_NAME,
    checkedAt,
    disabledRules: config.disabledRules,
    onlyRules: only,
    ...(config.skipNotes === '' ? {} : { skipNotes: config.skipNotes }),
    ...(Object.keys(overrides).length === 0 ? {} : { overrides }),
  }

  const readAndParse = async (source: { file?: string; material?: string }): Promise<{
    input: TableInput
    target: string
  }> => {
    const material = await readMaterial(ctx, {
      file: source.file,
      material: source.material,
      maxBytes: safeMaxBytes(config.maxMaterialBytes),
      agent: execution.agent,
      signal: execution.signal,
      remoteHost: execution.remoteHost,
    })
    try {
      return { input: parseMaterial(material.text, material.target), target: material.target }
    } catch (error: unknown) {
      throw new GongwenError(
        `材料 ${material.target} 无法解析：${messageOf(error)}`,
        ERROR_CODES.materialInvalid,
        { cause: error },
      )
    }
  }

  const files = request.files !== undefined
    ? request.files.map((entry) => entry.trim()).filter((entry) => entry !== '')
    : (request.file !== undefined && request.file.trim() !== '' ? [request.file.trim()] : [])
  let report: Report
  if (files.length > 1) {
    const checked: FileReport[] = []
    for (const file of files) {
      const parsed = await readAndParse({ file })
      checked.push({
        target: parsed.target,
        table: parsed.input,
        report: runCheck(parsed.input, ruleset, options),
      })
    }
    report = mergeFileReports(checked, ruleset, checkedAt)
  } else {
    const parsed = await readAndParse(
      files.length === 1 ? { file: files[0] as string } : { material: request.material },
    )
    report = runCheck(parsed.input, ruleset, options)
  }
  const sarif = request.sarif === true ? renderSarif(report, { ruleset }) : undefined
  return { output: buildOutput(report, sarif), report, ruleset }
}
