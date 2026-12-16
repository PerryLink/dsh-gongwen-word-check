import { HarnessError } from '@deepseek-ai/dsh-error'

/** Stable machine-readable failure codes for this checker. */
export const ERROR_CODES = {
  materialNotFound: 'GONGWEN_MATERIAL_NOT_FOUND',
  materialNotFile: 'GONGWEN_MATERIAL_NOT_FILE',
  materialTooLarge: 'GONGWEN_MATERIAL_TOO_LARGE',
  materialReadFailed: 'GONGWEN_MATERIAL_READ_FAILED',
  materialInvalid: 'GONGWEN_MATERIAL_INVALID',
  rulesetInvalid: 'GONGWEN_RULESET_INVALID',
  remoteUnsupported: 'GONGWEN_REMOTE_UNSUPPORTED',
} as const

/**
 * Expected checker failure. The tool registry preserves the stable code on
 * `tool/result`, so callers can route on it instead of parsing a message.
 */
export class GongwenError extends HarnessError {
  constructor(message: string, code: string, options?: ErrorOptions) {
    super(message, code, options)
  }
}
