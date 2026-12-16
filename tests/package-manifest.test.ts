import { access, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = dirname(dirname(fileURLToPath(import.meta.url)))

describe('shipped plugin surface', () => {
  it('declares the Web client and ships every optional surface', async () => {
    const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as {
      exports: Record<string, unknown>
      files: string[]
      dsh: { client?: { platform?: string; inject?: string[] } }
    }
    expect(manifest.dsh.client?.platform).toBe('web')
    expect(manifest.dsh.client?.inject).toContain('@deepseek-ai/dsh-client-locale')
    expect(manifest.dsh.client?.inject).toContain('@deepseek-ai/dsh-client-ui-tool')
    expect(manifest.exports['./client']).toBe('./client.js')
    for (const [file, manifestEntry] of [
      ['client.js', 'client.js'],
      ['skills/gongwen-word-check/SKILL.md', 'skills'],
      ['docs/DETAIL.md', 'docs/DETAIL.md'],
      ['docs/DETAIL.zh.md', 'docs/DETAIL.zh.md'],
      ['docs/assets/dsh-gongwen-word-check-detail.svg', 'docs/assets/dsh-gongwen-word-check-detail.svg'],
      ['docs/compatibility.md', 'docs/compatibility.md'],
      ['locale/en.json', 'locale/*.json'],
      ['locale/zh.json', 'locale/*.json'],
    ] as const) {
      expect(manifest.files).toContain(manifestEntry)
      await expect(access(join(root, file))).resolves.toBeUndefined()
    }
  })

  it('keeps each locale detail document to one feature image that exists', async () => {
    for (const locale of ['en', 'zh']) {
      const meta = JSON.parse(await readFile(join(root, 'locale', `${locale}.json`), 'utf8')) as {
        meta: { detail?: string }
      }
      expect(meta.meta.detail, locale).toBeTruthy()
      const detailPath = join(root, meta.meta.detail as string)
      const lines = (await readFile(detailPath, 'utf8')).split('\n').filter((line) => line.trim() !== '')
      expect(lines, locale).toHaveLength(1)
      const match = /^!\[[^\]]+\]\(([^)]+)\)$/.exec(lines[0] as string)
      expect(match, locale).not.toBeNull()
      await expect(access(join(dirname(detailPath), match?.[1] as string))).resolves.toBeUndefined()
    }
  })
})
