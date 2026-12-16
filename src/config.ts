import Schema from '@deepseek-ai/schemastery'

/**
 * Every tunable lives here so an operator can change behaviour from
 * `cordis.yml` without editing code (the family's "no hard-coded tunables"
 * redline). The rule pack itself is data as well and can be pointed elsewhere.
 */
export interface Config {
  /** Rule-pack path relative to the plugin package root. */
  rulesFile: string
  /** Rule ids disabled for this deployment. */
  disabledRules: string[]
  /** When non-empty, only these rule ids run. */
  onlyRules: string[]
  /**
   * Institutional document-kind vocabulary for GW-003. Empty keeps the value
   * declared by the rule pack (which ships empty, so the rule stays skipped).
   */
  docKinds: string[]
  /**
   * Institutional title-length limit for GW-005. Zero keeps the value declared
   * by the rule pack; this is not a national-standard number.
   */
  maxTitleLength: number
  /**
   * Institutional placeholder vocabulary for GW-007. Empty keeps the value
   * declared by the rule pack.
   */
  placeholderTerms: string[]
  /** Upper bound in bytes for one material input. */
  maxMaterialBytes: number
  /** Extra note appended to every `skipped` reason. */
  skipNotes: string
  /** Tool timeout budget in milliseconds. */
  timeoutMs: number
}

export const Config: Schema<Config> = Schema.object({
  rulesFile: Schema.string()
    .default('rules/gongwen-word-check.yaml')
    .description('规则库文件路径（相对插件包根目录）。替换该文件即可切换规则集版本。'),
  disabledRules: Schema.array(Schema.string())
    .default([])
    .description('要停用的规则 id 列表；停用的规则会出现在报告的 skipped 中。'),
  onlyRules: Schema.array(Schema.string())
    .default([])
    .description('只执行这些规则 id；留空表示执行全部规则。'),
  docKinds: Schema.array(Schema.string())
    .default([])
    .description('本机构允许的公文种类（覆盖 GW-003 的 values）；留空沿规则包取值。'),
  maxTitleLength: Schema.number()
    .default(0)
    .description('本机构的标题长度上限（覆盖 GW-005 的 maxLength）；0 表示沿用规则包取值。'),
  placeholderTerms: Schema.array(Schema.string())
    .default([])
    .description('要查找的模板占位符词表（覆盖 GW-007 的 terms）；留空沿规则包取值。'),
  maxMaterialBytes: Schema.number()
    .default(20 * 1024 * 1024)
    .description('单份材料允许读取的最大字节数（默认 20 MiB）。'),
  skipNotes: Schema.string()
    .default('')
    .description('附加到每条 skipped 说明后的备注，例如标注本机构实施细则。'),
  timeoutMs: Schema.number()
    .default(120000)
    .description('工具协作式超时预算（毫秒）。'),
})
