import type { GenStreamEvent, GenStreamStepId } from '@/lib/generationStream'

const STEP_START: Record<GenStreamStepId, string> = {
  formula: '正在匹配爆款公式…',
  outline: '正在规划内容大纲…',
  title: '正在撰写标题与话题…',
  notes: '正在撰写正文分页…',
  images: '正在生成配图…',
  save: '正在保存笔记…',
}

/** 从 SSE 事件解析进度条下方「真实阶段」文案 */
export function resolveLiveStageFromEvent(ev: GenStreamEvent): string | null {
  if (ev.type === 'step') {
    if (ev.status === 'start') return STEP_START[ev.step] || null
    if (ev.status === 'done' && ev.step === 'formula' && ev.data?.label) {
      return `已匹配：${String(ev.data.label)}`
    }
    if (ev.status === 'done') {
      const base = STEP_START[ev.step]?.replace(/…$/, '') || ev.step
      return `${base} ✓`
    }
  }
  if (ev.type === 'image_progress') {
    const cur = ev.current ?? 0
    const total = ev.total ?? '?'
    const phase = ev.phase === 'cover' ? '封面' : '正文页'
    return `配图 ${cur}/${total} · ${phase}`
  }
  if (ev.type === 'title' && ev.title) {
    const t = ev.title.length > 24 ? `${ev.title.slice(0, 24)}…` : ev.title
    return `标题已定：${t}`
  }
  return null
}
