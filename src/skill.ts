import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-skill'
import { PLUGIN_NAME, SKILL_NAME } from './constants.ts'
import { resolvePackageFile } from './paths.ts'
import { parseYaml } from './shared/yaml.ts'

const FALLBACK_DESCRIPTION =
  '核对党政机关公文台账的版头与主体要素，列出可逐条指认的差异和未执行的检查，不判断合规。'

interface SkillFrontmatter {
  description?: string
  whenToUse?: string
}

function readSkill(): { description: string; whenToUse?: string; content: string; path: string } {
  const path = resolvePackageFile('skills/gongwen-word-check/SKILL.md')
  const raw = readFileSync(path, 'utf8')
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(raw)
  if (match === null) return { description: FALLBACK_DESCRIPTION, content: raw.trim(), path }
  let meta: SkillFrontmatter = {}
  try {
    const parsed = parseYaml(match[1] as string)
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      meta = parsed as SkillFrontmatter
    }
  } catch {
    // A malformed frontmatter must not prevent the tool from loading; the
    // skill body is still usable with the built-in routing description.
  }
  return {
    description: typeof meta.description === 'string' && meta.description.trim() !== ''
      ? meta.description
      : FALLBACK_DESCRIPTION,
    ...(typeof meta.whenToUse === 'string' ? { whenToUse: meta.whenToUse } : {}),
    content: raw.slice(match[0].length).trim(),
    path,
  }
}

/**
 * Register the model- and user-invocable skill when the profile has a skill
 * registry. The optional service is injected, so the tool still loads in
 * profiles without skills.
 * @param ctx - context carrying `skills`.
 */
export function registerGongwenSkill(ctx: Context): (() => void) | undefined {
  let skill: ReturnType<typeof readSkill>
  try {
    skill = readSkill()
  } catch {
    return undefined
  }
  return ctx.skills.register({
    name: SKILL_NAME,
    description: skill.description,
    ...(skill.whenToUse === undefined ? {} : { whenToUse: skill.whenToUse }),
    source: 'bundled',
    provider: PLUGIN_NAME,
    path: skill.path,
    resourceBase: { kind: 'directory', path: dirname(skill.path) },
    content: skill.content,
    invocation: { modelInvocable: true, userInvocable: true },
  })
}
