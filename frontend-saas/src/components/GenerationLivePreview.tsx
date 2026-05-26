import type { LivePreviewState } from '@/lib/generationStream'
import XhsNotePreview from '@/components/XhsNotePreview'

interface GenerationLivePreviewProps {
  state: LivePreviewState
  topic?: string
}

export default function GenerationLivePreview({ state, topic }: GenerationLivePreviewProps) {
  const showPlaceholder = state.phase === 'running' && !state.title && !state.content && state.pages.length === 0

  const slides = state.pages.map(p => ({
    index: p.index,
    pageNo: p.pageNo,
    title: p.title,
    imageUrl: p.imageUrl,
    imageStatus: p.imageStatus,
  }))

  return (
    <div className="rounded-2xl border border-warm-200 bg-white/90 shadow-deep overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-warm-100 bg-gradient-to-r from-warm-50 to-white flex items-center justify-between shrink-0">
        <div>
          <div className="text-sm font-semibold text-ink-700">实时预览</div>
          <div className="text-[11px] text-ink-400 mt-0.5">小红书式布局 · 上图下文</div>
        </div>
        {state.imageTotal > 0 && (
          <div className="text-xs text-ink-500 tabular-nums">
            配图 {state.imagesDone}/{state.imageTotal}
          </div>
        )}
      </div>

      <div className="p-4 space-y-3">
        {showPlaceholder && (
          <div className="rounded-xl border border-dashed border-warm-200 p-6 text-center text-sm text-ink-400 mb-2">
            正在匹配公式与大纲…<br />
            <span className="text-xs">主题：{topic || '—'}</span>
          </div>
        )}

        {state.formulaLabel && (
          <div className="flex justify-center">
            <span className="text-xs px-2 py-1 rounded-lg bg-violet-50 text-violet-700">
              公式 · {state.formulaLabel}
            </span>
          </div>
        )}

        <div className="flex justify-center">
          <XhsNotePreview
            title={state.title}
            content={state.content}
            topics={state.topics}
            pages={slides.length ? slides : [{ index: 0, pageNo: 1, imageStatus: 'pending' as const }]}
            compact
          />
        </div>

        {state.phase === 'done' && (
          <div className="text-center text-sm text-emerald-600 py-1">
            ✓ 全部生成完成
          </div>
        )}

        {state.phase === 'error' && state.error && (
          <div className="text-sm text-coral-700 bg-coral-50 border border-coral-200 px-3 py-2 rounded-lg">
            {state.error}
          </div>
        )}
      </div>
    </div>
  )
}
