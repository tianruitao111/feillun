/** SaaS 极速模式 SSE 流式事件（与 backend generate/express/stream 对齐） */

export type GenStreamStepId = 'formula' | 'outline' | 'title' | 'notes' | 'images' | 'save'

export type GenStreamEvent =
  | { type: 'step'; step: GenStreamStepId; status: 'start' | 'done'; data?: Record<string, unknown> }
  | { type: 'title'; title: string; topics?: string[] }
  | { type: 'content'; content: string; pages?: LivePreviewPage[] }
  | { type: 'image_progress'; index: number; current?: number; total?: number; phase?: string }
  | { type: 'image'; index: number; imageUrl: string; pageNo?: number; title?: string }
  | { type: 'done'; note: { noteId: string | number; title?: string; content?: string }; warnings?: Array<{ code: string; level: string; message: string }> }
  | { type: 'error'; message: string; code?: string | null }

export type LivePageImageStatus = 'pending' | 'generating' | 'done'

export interface LivePreviewPage {
  index: number
  pageNo: number
  title?: string
  content?: string
  type?: string
  imageUrl?: string | null
  imageStatus: LivePageImageStatus
}

export interface LivePreviewState {
  phase: 'idle' | 'running' | 'done' | 'error'
  formulaLabel?: string
  title?: string
  topics: string[]
  content?: string
  pages: LivePreviewPage[]
  imageTotal: number
  imagesDone: number
  error?: string
  noteId?: string | number
}

export function createEmptyLivePreview(): LivePreviewState {
  return {
    phase: 'idle',
    topics: [],
    pages: [],
    imageTotal: 0,
    imagesDone: 0,
  }
}

function mergePages(
  existing: LivePreviewPage[],
  incoming: Array<Partial<LivePreviewPage> & { index: number }>,
): LivePreviewPage[] {
  const map = new Map(existing.map(p => [p.index, { ...p }]))
  for (const p of incoming) {
    const prev = map.get(p.index) || {
      index: p.index,
      pageNo: p.pageNo ?? p.index + 1,
      imageStatus: 'pending' as const,
    }
    map.set(p.index, {
      ...prev,
      ...p,
      pageNo: p.pageNo ?? prev.pageNo,
      imageStatus: p.imageStatus ?? prev.imageStatus,
    })
  }
  return [...map.values()].sort((a, b) => a.index - b.index)
}

export function applyGenStreamEvent(state: LivePreviewState, ev: GenStreamEvent): LivePreviewState {
  switch (ev.type) {
    case 'step':
      if (ev.status === 'start' && state.phase === 'idle') {
        return { ...state, phase: 'running' }
      }
      if (ev.step === 'formula' && ev.status === 'done') {
        return { ...state, formulaLabel: String(ev.data?.label || '') }
      }
      if (ev.step === 'outline' && ev.status === 'done' && Array.isArray(ev.data?.pages)) {
        return {
          ...state,
          pages: mergePages(state.pages, ev.data.pages as LivePreviewPage[]),
          imageTotal: Number(ev.data.pageCount) || state.imageTotal,
        }
      }
      if (ev.step === 'images' && ev.status === 'start') {
        const total = Number(ev.data?.total) || state.pages.length
        return {
          ...state,
          imageTotal: total,
          pages: state.pages.map(p => ({ ...p, imageStatus: p.imageStatus === 'done' ? 'done' : 'pending' })),
        }
      }
      return state

    case 'title':
      return { ...state, title: ev.title, topics: ev.topics || [] }

    case 'content':
      return {
        ...state,
        content: ev.content,
        pages: ev.pages?.length
          ? mergePages(state.pages, ev.pages.map(p => ({ ...p, imageStatus: p.imageStatus || 'pending' })))
          : state.pages,
      }

    case 'image_progress':
      return {
        ...state,
        pages: mergePages(state.pages, [{
          index: ev.index,
          pageNo: ev.index + 1,
          imageStatus: 'generating',
        }]),
      }

    case 'image':
      {
        const newPages = mergePages(state.pages, [{
          index: ev.index,
          pageNo: ev.pageNo ?? ev.index + 1,
          title: ev.title,
          imageUrl: ev.imageUrl,
          imageStatus: 'done',
        }])
        return {
          ...state,
          pages: newPages,
          imagesDone: newPages.filter(p => p.imageUrl).length,
        }
      }

    case 'done':
      return {
        ...state,
        phase: 'done',
        noteId: ev.note?.noteId,
        title: ev.note?.title ?? state.title,
        content: ev.note?.content ?? state.content,
      }

    case 'error':
      return { ...state, phase: 'error', error: ev.message }

    default:
      return state
  }
}

const SAAS_TOKEN_KEY = 'saas_token'

export async function streamExpressGeneration(
  body: {
    topic: string
    pageCount?: number
    productAssetId?: number | null
    personaAssetId?: number | null
  },
  onEvent: (ev: GenStreamEvent) => void,
): Promise<void> {
  return streamSaasGeneration('/api/saas/generate/express/stream', body, onEvent)
}

export async function streamGuidedGeneration(
  body: Record<string, unknown>,
  onEvent: (ev: GenStreamEvent) => void,
): Promise<void> {
  return streamSaasGeneration('/api/saas/generate/guided/stream', body, onEvent)
}

export type BatchStreamEvent =
  | GenStreamEvent
  | { type: 'batch_start'; total: number; mode: string }
  | { type: 'task_start'; index: number; total: number; topic: string }
  | { type: 'task_done'; index: number; total: number; topic: string; note: { noteId: string | number; title?: string } }
  | { type: 'task_error'; index: number; total: number; topic: string; message: string }
  | { type: 'batch_done'; total: number; results?: unknown[] }

export async function streamBatchGeneration(
  body: {
    mode: 'express' | 'guided'
    tasks: Array<{ topic: string; pageCount?: number }>
    productAssetId?: number | null
    personaAssetId?: number | null
    industry?: string | null
    formulaId?: string
    wordCount?: string
    pageCount?: number
  },
  onEvent: (ev: BatchStreamEvent) => void,
): Promise<void> {
  return streamSaasGeneration('/api/saas/generate/batch/stream', body, onEvent as (ev: GenStreamEvent) => void)
}

export type CalendarStreamEvent =
  | GenStreamEvent
  | { type: 'batch_start'; total: number; planDate: string }
  | {
      type: 'task_start'
      planIndex: number
      batchIndex?: number
      total: number
      topic: string
      subThemeLabel?: string | null
    }
  | {
      type: 'task_done'
      planIndex: number
      batchIndex?: number
      total: number
      topic: string
      note: { noteId: string | number; title?: string; content?: string }
    }
  | {
      type: 'task_error'
      planIndex: number
      batchIndex?: number
      total: number
      topic: string
      message: string
    }
  | { type: 'batch_done'; total: number; planDate: string; results?: unknown[] }

/** 日历排期 · 单条 SSE */
export async function streamScheduledGeneration(
  body: { planDate: string; planIndex: number },
  onEvent: (ev: GenStreamEvent) => void,
): Promise<void> {
  return streamSaasGeneration('/api/saas/generate/scheduled/stream', body, onEvent)
}

/** 日历 · 单日批量 SSE（默认全部待生成，或指定 planIndices） */
export async function streamCalendarDayGeneration(
  planDate: string,
  onEvent: (ev: CalendarStreamEvent) => void,
  planIndices?: number[],
): Promise<void> {
  return streamSaasGeneration(
    `/api/saas/calendar/${planDate}/generate/stream`,
    planIndices?.length ? { planIndices } : {},
    onEvent as (ev: GenStreamEvent) => void,
  )
}

async function streamSaasGeneration(
  url: string,
  body: Record<string, unknown>,
  onEvent: (ev: GenStreamEvent) => void,
): Promise<void> {
  const token = localStorage.getItem(SAAS_TOKEN_KEY)
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    let message = `请求失败（HTTP ${res.status}）`
    try {
      const j = await res.json()
      if (j?.message) message = j.message
    } catch { /* ignore */ }
    throw new Error(message)
  }

  const reader = res.body?.getReader()
  if (!reader) throw new Error('浏览器不支持流式响应')

  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const chunks = buffer.split('\n\n')
    buffer = chunks.pop() || ''
    for (const chunk of chunks) {
      const line = chunk.split('\n').find(l => l.startsWith('data: '))
      if (!line) continue
      try {
        onEvent(JSON.parse(line.slice(6)) as GenStreamEvent)
      } catch { /* ignore malformed */ }
    }
  }
}
