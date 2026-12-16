/*
 * Web Client half of the checker bundle.
 *
 * It only renders the result recorded by the Host tool: the Host owns the
 * check, the session log owns the facts, and this view never reads a file or
 * computes a verdict. `presentationMeta` supplies bounded structured facts for
 * the summary; the full Markdown report remains available in the expanded
 * body for replay and for a reader who wants every line.
 */
window.__ModuleLoader__.load({
  id: 'dsh-gongwen-word-check',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'gongwen-check'

    const STRINGS = {
      zh: {
        title: '公文台账核对',
        preparing: '等待参数',
        running: '核对中…',
        failed: '检查失败',
        viewReport: '查看完整报告',
        severityError: '错误',
        severityWarn: '提示',
        severityInfo: '参考',
        notRun: '未执行 {count}',
        locatorRow: '第{row}行',
        issueMore: '另有 {count} 条差异，见完整报告',
        skipMore: '另有 {count} 项未执行，见完整报告',
        skipItem: '未执行 {rule}：{reason}',
        open: '打开检查对象',
        inspect: '查看轨迹',
      },
      en: {
        title: 'Document register check',
        preparing: 'Waiting for arguments',
        running: 'Checking…',
        failed: 'Check failed',
        viewReport: 'View full report',
        severityError: 'Error',
        severityWarn: 'Warning',
        severityInfo: 'Info',
        notRun: '{count} not run',
        locatorRow: 'row {row}',
        issueMore: '{count} more findings in the full report',
        skipMore: '{count} more checks not run; see the full report',
        skipItem: 'Not run {rule}: {reason}',
        open: 'Open checked file',
        inspect: 'View trajectory',
      },
    }

    function labelOf(props) {
      const t = props.t
      return (key, params) => {
        if (typeof t === 'function') return t(key, params)
        let text = STRINGS.zh[key] ?? STRINGS.en[key] ?? key
        if (params !== undefined) {
          for (const [name, value] of Object.entries(params)) {
            text = text.split(`{${name}}`).join(String(value))
          }
        }
        return text
      }
    }

    function resultText(block) {
      if (!block || !Array.isArray(block.content)) return ''
      const parts = []
      for (const item of block.content) {
        if (item && item.type === 'text' && typeof item.text === 'string') parts.push(item.text)
        else if (item !== undefined && item !== null) parts.push(JSON.stringify(item, null, 2))
      }
      return parts.join('\n')
    }

    function metaOf(block) {
      if (!block || typeof block.meta !== 'object' || block.meta === null) return undefined
      return block.meta
    }

    function summaryText(meta, fallback, label) {
      if (meta && meta.summary && typeof meta.summary === 'object') {
        const s = meta.summary
        const parts = [
          `${label('severityError')} ${s.error ?? 0}`,
          `${label('severityWarn')} ${s.warn ?? 0}`,
          `${label('severityInfo')} ${s.info ?? 0}`,
        ]
        if (typeof meta.skippedCount === 'number') parts.push(label('notRun', { count: meta.skippedCount }))
        return parts.join(' · ')
      }
      return fallback
    }

    function stateOf(phase, block) {
      if (phase !== 'result') return phase === 'preparing' ? 'preparing' : 'running'
      if (block.isError) return block.error && block.error.code === 'interrupted' ? 'stopped' : 'error'
      return 'ok'
    }

    function severityText(label, severity) {
      if (severity === 'error') return label('severityError')
      if (severity === 'warn') return label('severityWarn')
      if (severity === 'info') return label('severityInfo')
      return typeof severity === 'string' ? severity : ''
    }

    function locatorText(locator, label) {
      if (!locator || typeof locator !== 'object') return ''
      const parts = []
      if (locator.file) parts.push(String(locator.file))
      if (locator.row !== undefined) parts.push(label('locatorRow', { row: locator.row }))
      if (locator.column) parts.push(String(locator.column))
      return parts.length === 0 ? '' : `[${parts.join(' · ')}] `
    }

    const styles = {
      root: { display: 'flex', flexDirection: 'column', color: 'var(--dsw-alias-label-primary)' },
      chevron: { flex: 'none', width: 12, color: 'var(--dsw-alias-label-secondary)', fontSize: 10 },
      summary: {
        display: 'flex', alignItems: 'center', gap: 6, minHeight: 24, cursor: 'pointer',
        listStyle: 'none', fontSize: 13, lineHeight: '24px',
      },
      dot: { flex: 'none', width: 6, height: 6, borderRadius: '50%', background: 'var(--dsw-alias-state-warn-primary)' },
      dotError: { background: 'var(--dsw-alias-state-error-primary)' },
      dotOk: { background: 'var(--dsw-alias-state-success-primary)' },
      title: { flex: 'none', fontWeight: 400 },
      summaryText: {
        flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis',
        whiteSpace: 'nowrap', color: 'var(--dsw-alias-label-secondary)',
        fontSize: 'var(--dsh-content-font-size-secondary, 13px)',
      },
      body: { padding: '6px 0 0 12px', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 },
      issue: { lineHeight: 1.5, color: 'var(--dsw-alias-label-primary)' },
      issueMeta: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12 },
      skipped: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12, lineHeight: 1.5 },
      report: {
        margin: 0, padding: 8, maxHeight: 360, overflow: 'auto',
        borderRadius: 6, border: '1px solid var(--dsw-alias-border-l1)',
        background: 'var(--dsw-alias-bg-layer-2)', color: 'var(--dsw-alias-label-primary)',
        whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 12, lineHeight: 1.5,
      },
      actions: { display: 'flex', gap: 8 },
      button: {
        cursor: 'pointer', border: 0, background: 'transparent', padding: 0,
        color: 'var(--dsw-alias-brand-primary)', fontSize: 12,
      },
    }

    function Card(props) {
      const { phase, block, toolName } = props
      const label = labelOf(props)
      const settled = phase === 'result'
      const state = stateOf(phase, block)
      const meta = settled ? metaOf(block) : undefined
      const issues = meta && Array.isArray(meta.issues) ? meta.issues : []
      const skipped = meta && Array.isArray(meta.skipped) ? meta.skipped : []
      const text = settled ? resultText(block) : ''
      const headline = settled
        ? summaryText(meta, block.isError ? label('failed') : label('viewReport'), label)
        : phase === 'preparing' ? label('preparing') : label('running')
      const dotStyle = state === 'error' || state === 'stopped'
        ? Object.assign({}, styles.dot, styles.dotError)
        : state === 'ok' ? Object.assign({}, styles.dot, styles.dotOk) : styles.dot

      const body = []
      if (settled) {
        if (issues.length > 0) {
          for (const issue of issues.slice(0, 8)) {
            body.push(h('div', { key: `${issue.ruleId}-${body.length}`, style: styles.issue },
              h('span', { style: styles.issueMeta }, `${severityText(label, issue.severity)} · ${locatorText(issue.locator, label)}`),
              `${issue.ruleId || ''} ${issue.found || ''}`))
          }
          if ((meta.issueCount || 0) > 8) {
            body.push(h('div', { key: 'issue-more', style: styles.skipped }, label('issueMore', { count: meta.issueCount - 8 })))
          }
        }
        if (skipped.length > 0) {
          for (const [index, entry] of skipped.slice(0, 8).entries()) {
            body.push(h('div', { key: `skip-${index}-${entry.rule}`, style: styles.skipped },
              label('skipItem', { rule: entry.rule, reason: entry.reason })))
          }
          if ((meta.skippedCount || 0) > 8) {
            body.push(h('div', { key: 'skip-more', style: styles.skipped }, label('skipMore', { count: meta.skippedCount - 8 })))
          }
        }
        if (text !== '') body.push(h('pre', { key: 'report', style: styles.report }, text))
        if (props.inspect !== undefined || meta && meta.openTarget && props.openFile) {
          const actions = []
          if (meta && meta.openTarget && props.openFile) {
            actions.push(h('button', {
              key: 'open', type: 'button', style: styles.button,
              onClick: () => props.openFile(meta.openTarget),
            }, label('open')))
          }
          if (props.inspect !== undefined) {
            actions.push(h('button', {
              key: 'inspect', type: 'button', style: styles.button, onClick: props.inspect,
            }, label('inspect')))
          }
          if (actions.length > 0) body.push(h('div', { key: 'actions', style: styles.actions }, ...actions))
        }
      }

      if (!settled) {
      return h('div', { 'data-tool': toolName, 'data-state': state, style: styles.root },
          h('div', { style: styles.summary },
            h('span', { style: styles.chevron, 'aria-hidden': true }, state === 'preparing' ? '·' : '…'),
            h('span', { style: dotStyle }),
            h('span', { style: styles.title }, label('title')),
            h('span', { style: styles.summaryText }, headline)))
      }

      return h('details', { 'data-tool': toolName, 'data-state': state, style: styles.root },
        h('summary', { style: styles.summary },
          h('span', { style: styles.chevron, 'aria-hidden': true }, '▸'),
          h('span', { style: dotStyle }),
          h('span', { style: styles.title }, label('title')),
          h('span', { style: styles.summaryText }, headline)),
        h('div', { style: styles.body }, ...body))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'gongwen-word-check: client locale')
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview',
          key: 'gongwen_word_check',
          locale: NS,
        }, Card))
      },
    }
  },
})
