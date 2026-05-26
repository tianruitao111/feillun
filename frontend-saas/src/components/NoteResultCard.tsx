import { useMemo, useState } from 'react'
import api, { generateRequestConfig } from '@/lib/api'
import { extractApiError } from '@/lib/extractApiError'
import type { SaasNote, SaasNotePage } from '@/lib/types'
import XhsNotePreview, { normalizeNotePages, parseNoteTopics } from '@/components/XhsNotePreview'

interface NoteResultCardProps {
  note: SaasNote
  onNoteChange?: (note: SaasNote) => void
  headerTitle?: string
  headerHint?: string
}

export default function NoteResultCard({
  note,
  onNoteChange,
  headerTitle = '笔记预览',
  headerHint = '上方滑动看图 · 下方标题正文话题 · 可单张重生成',
}: NoteResultCardProps) {
  const pages = useMemo(() => normalizeNotePages(note), [note])
  const topics = useMemo(() => parseNoteTopics(note.topics), [note.topics])
  const [regeneratingIndex, setRegeneratingIndex] = useState<number | null>(null)
  const [regenError, setRegenError] = useState('')

  const regenPage = async (pageIndex: number) => {
    setRegenError('')
    setRegeneratingIndex(pageIndex)
    try {
      const { data } = await api.post(
        `/generate/notes/${note.id}/pages/${pageIndex}/regenerate-image`,
        {},
        generateRequestConfig,
      )
      if (data?.note) onNoteChange?.(data.note)
    } catch (err: unknown) {
      setRegenError(extractApiError(err, '重新生成失败'))
    } finally {
      setRegeneratingIndex(null)
    }
  }

  return (
    <div className="rounded-2xl border border-warm-200 bg-white shadow-deep overflow-hidden flex flex-col">
      <div className="px-4 py-3 border-b border-warm-100 bg-gradient-to-r from-emerald-50/80 to-warm-50 shrink-0">
        <div className="text-sm font-semibold text-ink-700">{headerTitle}</div>
        <div className="text-[11px] text-ink-400 mt-0.5">{headerHint}</div>
      </div>

      <div className="p-4 flex justify-center">
        <XhsNotePreview
          title={note.title}
          content={note.content}
          topics={topics}
          pages={pages}
          onRegeneratePage={regenPage}
          regeneratingIndex={regeneratingIndex}
          imagesSkippedHint={
            note.generationMeta?.imagesSkipped
              ? (note.generationMeta as { imagesSkippedReason?: string }).imagesSkippedReason || '配图未生成，可在设置中配置图像引擎'
              : undefined
          }
        />
      </div>

      {regenError && (
        <div className="mx-4 mb-4 text-sm text-coral-700 bg-coral-50 border border-coral-200 px-3 py-2 rounded-lg">
          {regenError}
        </div>
      )}
    </div>
  )
}

export function livePreviewToNote(
  live: {
    title?: string
    topics?: string[]
    content?: string
    pages: Array<{
      index: number
      pageNo?: number
      title?: string
      content?: string
      type?: string
      imageUrl?: string | null
    }>
    noteId?: string | number
  },
  fallback: Partial<SaasNote> = {},
): SaasNote {
  const pages: SaasNotePage[] = live.pages.map(p => ({
    index: p.index,
    pageNo: p.pageNo ?? p.index + 1,
    title: p.title || '',
    content: p.content || '',
    type: p.type,
    imageUrl: p.imageUrl,
  }))
  return {
    id: Number(live.noteId ?? fallback.id ?? 0),
    title: live.title || fallback.title || '',
    content: live.content || fallback.content || '',
    topics: (live.topics || []).join(' ') || fallback.topics || '',
    pages,
    coverUrl: pages[0]?.imageUrl || fallback.coverUrl || null,
    imageUrls: pages.filter(p => p.imageUrl).map(p => p.imageUrl!),
    industryId: fallback.industryId || null,
    generationMode: fallback.generationMode || 'express',
    status: fallback.status || 'draft',
    publishedTaskId: null,
    createdAt: fallback.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    generationMeta: fallback.generationMeta || null,
  }
}
