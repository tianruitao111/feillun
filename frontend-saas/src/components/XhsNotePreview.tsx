import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SaasNote, SaasNotePage } from '@/lib/types'

export function parseNoteTopics(topics: SaasNote['topics']): string[] {
  if (!topics) return []
  if (Array.isArray(topics)) return topics.map(t => String(t).replace(/^#/, ''))
  return String(topics)
    .split(/[\s,，]+/)
    .map(t => t.replace(/^#/, '').trim())
    .filter(Boolean)
}

export function normalizeNotePages(note: SaasNote | { pages?: SaasNotePage[] }): SaasNotePage[] {
  return (note.pages || []).map((p, i) => ({
    ...p,
    index: p.index ?? i,
    pageNo: p.pageNo ?? (p.index ?? i) + 1,
    title: p.title || '',
    content: p.content || '',
  }))
}

export interface PreviewSlide {
  index: number
  pageNo: number
  imageUrl?: string | null
  title?: string
  imageStatus?: 'pending' | 'generating' | 'done'
}

interface XhsNotePreviewProps {
  title?: string
  content?: string
  topics?: string[] | SaasNote['topics']
  pages?: SaasNotePage[] | PreviewSlide[]
  /** 单张重生成 */
  onRegeneratePage?: (pageIndex: number) => void | Promise<void>
  regeneratingIndex?: number | null
  imagesSkippedHint?: string
  compact?: boolean
  showPageBadge?: boolean
}

export default function XhsNotePreview({
  title = '',
  content = '',
  topics: topicsProp,
  pages = [],
  onRegeneratePage,
  regeneratingIndex = null,
  compact = false,
  showPageBadge = true,
  imagesSkippedHint,
}: XhsNotePreviewProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [activeSlide, setActiveSlide] = useState(0)
  const topics = useMemo(() => {
    if (Array.isArray(topicsProp) && topicsProp.every(t => typeof t === 'string')) {
      return topicsProp as string[]
    }
    return parseNoteTopics(topicsProp as SaasNote['topics'])
  }, [topicsProp])

  const slides: PreviewSlide[] = useMemo(() => {
    if (!pages.length) return [{ index: 0, pageNo: 1, imageStatus: 'pending' }]
    return pages.map((p, i) => ({
      index: p.index ?? i,
      pageNo: p.pageNo ?? (p.index ?? i) + 1,
      imageUrl: 'imageUrl' in p ? p.imageUrl : undefined,
      title: p.title,
      imageStatus: 'imageStatus' in p ? p.imageStatus : (p.imageUrl ? 'done' : 'pending'),
    }))
  }, [pages])

  const scrollTo = useCallback((idx: number) => {
    const el = scrollRef.current
    if (!el) return
    const w = el.clientWidth
    el.scrollTo({ left: idx * w, behavior: 'smooth' })
    setActiveSlide(idx)
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const onScroll = () => {
      const w = el.clientWidth || 1
      setActiveSlide(Math.round(el.scrollLeft / w))
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const maxH = compact ? 'max-h-[420px]' : 'max-h-[560px]'

  return (
    <div className={`mx-auto w-full max-w-[340px] bg-white rounded-2xl border border-warm-200 shadow-sm overflow-hidden ${maxH} flex flex-col`}>
      {/* 图片轮播区 — 类似小红书笔记详情上半部分 */}
      <div className="relative shrink-0 bg-ink-900/5">
        <div
          ref={scrollRef}
          className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide touch-pan-x"
          style={{ scrollbarWidth: 'none' }}
        >
          {slides.map((slide, i) => {
            const loading = regeneratingIndex === slide.index || slide.imageStatus === 'generating'
            return (
              <div
                key={slide.index}
                className="w-full shrink-0 snap-center aspect-[3/4] relative bg-warm-100"
              >
                {loading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-coral-50 to-warm-50">
                    <div className="w-9 h-9 rounded-full border-2 border-coral-300 border-t-coral-600 animate-spin" />
                    <span className="text-xs text-coral-600">AI 绘图中</span>
                  </div>
                ) : slide.imageUrl ? (
                  <img src={slide.imageUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-ink-400 p-6 text-center">
                    {onRegeneratePage ? '暂无配图，可点下方重新生成' : '配图生成中…'}
                  </div>
                )}
                {showPageBadge && (
                  <span className="absolute top-2 left-2 text-[10px] px-2 py-0.5 rounded-full bg-black/45 text-white backdrop-blur-sm">
                    {i === 0 ? '封面' : `${i + 1}/${slides.length}`}
                  </span>
                )}
                {onRegeneratePage && (
                  <button
                    type="button"
                    onClick={() => onRegeneratePage(slide.index)}
                    disabled={loading || regeneratingIndex != null}
                    className="absolute bottom-2 right-2 text-[11px] px-2.5 py-1 rounded-full bg-white/90 text-ink-700 shadow hover:bg-white disabled:opacity-50"
                  >
                    {loading ? '…' : '↻ 重生成'}
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="上一张"
              onClick={() => scrollTo(Math.max(0, activeSlide - 1))}
              disabled={activeSlide <= 0}
              className="absolute left-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/30 text-white text-sm disabled:opacity-30"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="下一张"
              onClick={() => scrollTo(Math.min(slides.length - 1, activeSlide + 1))}
              disabled={activeSlide >= slides.length - 1}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/30 text-white text-sm disabled:opacity-30"
            >
              ›
            </button>
            <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`第 ${i + 1} 张`}
                  onClick={() => scrollTo(i)}
                  className={`w-1.5 h-1.5 rounded-full transition ${i === activeSlide ? 'bg-white scale-125' : 'bg-white/50'}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* 文案区 — 小红书式标题 + 正文 + 话题 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-0">
        {imagesSkippedHint && !slides.some(s => s.imageUrl) && (
          <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 mb-1">
            {imagesSkippedHint}
          </div>
        )}
        {title ? (
          <h2 className="text-base font-bold text-ink-800 leading-snug">{title}</h2>
        ) : (
          <div className="h-5 w-3/4 bg-warm-100 rounded animate-pulse" />
        )}
        {content ? (
          <pre className="text-sm text-ink-600 whitespace-pre-wrap leading-relaxed font-sans">{content}</pre>
        ) : (
          <div className="space-y-2">
            <div className="h-3 w-full bg-warm-100 rounded animate-pulse" />
            <div className="h-3 w-5/6 bg-warm-100 rounded animate-pulse" />
          </div>
        )}
        {topics.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {topics.map(t => (
              <span key={t} className="text-[11px] text-coral-600">#{t}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
