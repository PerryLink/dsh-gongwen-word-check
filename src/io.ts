/**
 * Material acquisition for the checker.
 *
 * The tool uses DSH's filesystem and working-directory services when the
 * profile provides them: relative paths resolve against the Session directory,
 * reads follow the same authority as the built-in `read` tool, and the path
 * reported to the user is the backend's display path. A profile without those
 * services still works through Node's local filesystem. The tool itself is
 * local-only until it declares and implements an execution-host binding.
 */

import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { FileSystem } from '@deepseek-ai/dsh-fs'
import type { WorkingDirectoryService } from '@deepseek-ai/dsh-working-directory'
import { ERROR_CODES, GongwenError } from './errors.ts'

/** One acquired material, already decoded as UTF-8 text. */
export interface Material {
  /** The material text. */
  text: string
  /** The display target recorded in the report. */
  target: string
}

/** Where a material came from, plus the runtime facts needed to acquire it. */
export interface MaterialRequest {
  file?: string | undefined
  material?: string | undefined
  maxBytes: number
  agent?: Agent | undefined
  signal: AbortSignal
  /** True when the call has already been bound to a non-local execution host. */
  remoteHost?: boolean | undefined
}

/** Read a service without making it a hard Cordis dependency. */
function optionalService<T>(ctx: Context, name: string): T | undefined {
  const get = (ctx as unknown as { get?: (service: string) => unknown }).get
  if (typeof get !== 'function') return undefined
  return get.call(ctx, name) as T | undefined
}

function tooLarge(target: string, maxBytes: number, actual: number): GongwenError {
  return new GongwenError(
    `材料过大：${target} 为 ${actual} 字节，超过上限 ${maxBytes} 字节`,
    ERROR_CODES.materialTooLarge,
  )
}

function checkTextSize(target: string, text: string, maxBytes: number): void {
  const bytes = Buffer.byteLength(text, 'utf8')
  if (bytes > maxBytes) throw tooLarge(target, maxBytes, bytes)
}

function cancelled(signal: AbortSignal, error: unknown): boolean {
  if (signal.aborted) return true
  const detail = error as { name?: unknown; code?: unknown } | undefined
  return detail?.name === 'AbortError' || detail?.code === 'ABORT_ERR'
}

/** Resolve the Session directory when the profile provides one. */
async function sessionDirectory(ctx: Context, request: MaterialRequest): Promise<string | undefined> {
  const workingDirectory = optionalService<WorkingDirectoryService>(ctx, 'workingDirectory')
  if (workingDirectory === undefined || request.agent === undefined) return undefined
  return workingDirectory.ensure(request.agent, request.signal)
}

/**
 * Read one material from either a file or inline text.
 * @param ctx - plugin context; optional DSH services are looked up at call time.
 * @param request - the source, limits, agent and cancellation signal.
 * @returns the material text and its display target.
 */
export async function readMaterial(ctx: Context, request: MaterialRequest): Promise<Material> {
  if (request.remoteHost === true) {
    throw new GongwenError(
      '本检查目前只读取本机工作区；不支持 SSH/远程执行主机中的材料',
      ERROR_CODES.remoteUnsupported,
    )
  }

  if (request.file !== undefined && request.file.trim() !== '') {
    const file = request.file
    const fs = optionalService<FileSystem>(ctx, 'fs')
    if (fs !== undefined) {
      const cwd = await sessionDirectory(ctx, request)
      const target = await fs.resolve(file, {
        ...(cwd === undefined ? {} : { cwd }),
        signal: request.signal,
      })
      const info = await fs.stat(target, request.signal)
      if (info === undefined) {
        throw new GongwenError(`材料文件不存在：${target.displayPath}`, ERROR_CODES.materialNotFound)
      }
      if (info.type !== 'file') {
        throw new GongwenError(`材料不是普通文件：${target.displayPath}`, ERROR_CODES.materialNotFile)
      }
      if (info.size !== undefined && info.size > request.maxBytes) {
        throw tooLarge(target.displayPath, request.maxBytes, info.size)
      }
      let text: string
      try {
        text = await fs.readText(target, request.signal)
      } catch (error: unknown) {
        if (cancelled(request.signal, error)) throw error
        throw new GongwenError(
          `材料无法读取：${target.displayPath}`,
          ERROR_CODES.materialReadFailed,
          { cause: error },
        )
      }
      checkTextSize(target.displayPath, text, request.maxBytes)
      return { text, target: target.displayPath }
    }

    const cwd = await sessionDirectory(ctx, request)
    const path = resolve(cwd ?? process.cwd(), file)
    let info
    try {
      info = await stat(path)
    } catch (error: unknown) {
      if (cancelled(request.signal, error)) throw error
      const code = (error as NodeJS.ErrnoException | undefined)?.code
      if (code === 'ENOENT' || code === 'ENOTDIR') {
        throw new GongwenError(`材料文件不存在：${path}`, ERROR_CODES.materialNotFound, { cause: error })
      }
      throw new GongwenError(`材料无法读取：${path}`, ERROR_CODES.materialReadFailed, { cause: error })
    }
    if (!info.isFile()) throw new GongwenError(`材料不是普通文件：${path}`, ERROR_CODES.materialNotFile)
    if (info.size > request.maxBytes) throw tooLarge(path, request.maxBytes, info.size)
    try {
      const text = await readFile(path, { encoding: 'utf8', signal: request.signal })
      checkTextSize(path, text, request.maxBytes)
      return { text, target: path }
    } catch (error: unknown) {
      if (error instanceof GongwenError) throw error
      if (cancelled(request.signal, error)) throw error
      throw new GongwenError(`材料无法读取：${path}`, ERROR_CODES.materialReadFailed, { cause: error })
    }
  }

  if (request.material !== undefined && request.material.trim() !== '') {
    checkTextSize('(内联材料)', request.material, request.maxBytes)
    return { text: request.material, target: '(内联材料)' }
  }

  throw new GongwenError('必须提供 file 或 material 之一', ERROR_CODES.materialInvalid)
}
