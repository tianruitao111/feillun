import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import dayjs from 'dayjs'
import GenerationProgress, { NOTE_GENERATION_STEPS, useSimulatedGenerationProgress } from '@/components/GenerationProgress'
import GenerationLivePreview from '@/components/GenerationLivePreview'
import {
  applyGenStreamEvent,
  createEmptyLivePreview,
  streamCalendarDayGeneration,
  type CalendarStreamEvent,
  type GenStreamEvent,
  type LivePreviewState,
} from '@/lib/generationStream'
import { resolveLiveStageFromEvent } from '@/lib/liveStageLabel'
import type { CalendarPlanItem } from '@/lib/types'

type TaskStatus = 'pending' | 'running' | 'done' | 'error'

const STEP_IDS = NOTE_GENERATION_STEPS.map(s => s.id)

function stepProgressPercent(stepId: string, subRatio = 1) {
  const idx = STEP_IDS.indexOf(stepId)
  if (idx < 0) return 10
  return Math.round(((idx + subRatio) / STEP_IDS.length) * 96)
}

function isGenEvent(ev: CalendarStreamEvent): ev is GenStreamEvent {
  return !['batch_start', 'task_start', 'task_done', 'task_error', 'batch_done'].includes(ev.type)
}

interface CalendarDayStudioProps {
  planDate: string
  items: CalendarPlanItem[]
  /** null = 全部待生成；否则只生成指定索引 */
  planIndices: number[] | null
  onClose: () => void
  onRefresh: () => void
}

export default function CalendarDayStudio({
  planDate,
  items,
  planIndices,
  onClose,
  onRefresh,
}: CalendarDayStudioProps) {
  const queueIndices = useMemo(() => {
    if (planIndices?.length) return planIndices
    return items
      .map((it, idx) => ({ it, idx }))
      .filter(({ it }) => !it.status || it.status === 'planned')
      .map(({ idx }) => idx)
  }, [items, planIndices])

  const [taskStatus, setTaskStatus] = useState<Record<number, TaskStatus>>(() => {
    const m: Record<number, TaskStatus> = {}
    for (const idx of queueIndices) m[idx] = 'pending'
    return m
  })
  const [taskNotes, setTaskNotes] = useState<Record<number, { noteId: string | number; title?: string }>>({})
  const [taskErrors, setTaskErrors] = useState<Record<number, string>>({})
  const [activeIndex, setActiveIndex] = useState<number | null>(queueIndices[0] ?? null)
  const [livePreview, setLivePreview] = useState<LivePreviewState>(createEmptyLivePreview())
  const [liveStageLabel, setLiveStageLabel] = useState('')
  const [batchTotal, setBatchTotal] = useState(queueIndices.length)
  const [batchDone, setBatchDone] = useState(0)
  const [phase, setPhase] = useState<'idle' | 'running' | 'done' | 'error'>('idle')
  const [fatalError, setFatalError] = useState('')
  const startedRef = useRef(false)
  const activeIndexRef = useRef<number | null>(queueIndices[0] ?? null)
  const genProgress = useSimulatedGenerationProgress(NOTE_GENERATION_STEPS, 600_000)

  const weekdayLabel = items[0]?.weekdayLabel

  const stats = useMemo(() => {
    const planned = items.filter(it => !it.status || it.status === 'planned').length
    const generated = items.filter(it => it.status === 'generated').length
    return { planned, generated, total: items.length }
  }, [items])

  const applyGenEvent = useCallback((ev: GenStreamEvent) => {
    setLivePreview(prev => applyGenStreamEvent(prev, ev))
    const stage = resolveLiveStageFromEvent(ev)
    if (stage) setLiveStageLabel(stage)

    if (ev.type === 'step') {
      genProgress.jumpToStep(ev.step)
      if (ev.status === 'done') genProgress.bumpProgress(stepProgressPercent(ev.step))
    }
    if (ev.type === 'title') {
      genProgress.jumpToStep('title')
      genProgress.bumpProgress(stepProgressPercent('title', 1))
    }
    if (ev.type === 'content') {
      genProgress.jumpToStep('notes')
      genProgress.bumpProgress(stepProgressPercent('notes', 1))
    }
    if (ev.type === 'image_progress') {
      genProgress.jumpToStep('images')
      const total = ev.total || 1
      genProgress.bumpProgress(stepProgressPercent('images', Math.min((ev.current || 0) / total, 0.95)))
    }
    if (ev.type === 'image') genProgress.jumpToStep('images')
    if (ev.type === 'done') {
      genProgress.jumpToStep('save')
      genProgress.finish()
    }
    if (ev.type === 'error') genProgress.fail(ev.message)
  }, [genProgress])

  const handleStreamEvent = useCallback((ev: CalendarStreamEvent) => {
    if (ev.type === 'batch_start') {
      setBatchTotal(ev.total)
      setPhase('running')
      return
    }
    if (ev.type === 'task_start') {
      activeIndexRef.current = ev.planIndex
      setActiveIndex(ev.planIndex)
      setTaskStatus(prev => ({ ...prev, [ev.planIndex]: 'running' }))
      setLiveStageLabel('')
      setLivePreview({ ...createEmptyLivePreview(), phase: 'running' })
      genProgress.reset()
      genProgress.start()
      return
    }
    if (ev.type === 'task_done') {
      setTaskStatus(prev => ({ ...prev, [ev.planIndex]: 'done' }))
      setTaskNotes(prev => ({
        ...prev,
        [ev.planIndex]: { noteId: ev.note.noteId, title: ev.note.title },
      }))
      setBatchDone(d => d + 1)
      return
    }
    if (ev.type === 'task_error') {
      setTaskStatus(prev => ({ ...prev, [ev.planIndex]: 'error' }))
      setTaskErrors(prev => ({ ...prev, [ev.planIndex]: ev.message }))
      setBatchDone(d => d + 1)
      genProgress.fail(ev.message)
      return
    }
    if (ev.type === 'batch_done') {
      setPhase('done')
      onRefresh()
      return
    }
    if (isGenEvent(ev)) {
      const wrapped = ev as GenStreamEvent & { planIndex?: number }
      if (wrapped.planIndex != null && wrapped.planIndex !== activeIndexRef.current) return
      applyGenEvent(ev)
    }
  }, [applyGenEvent, genProgress, onRefresh])

  const startGeneration = useCallback(async () => {
    if (queueIndices.length === 0) {
      setFatalError('没有待生成的排期')
      return
    }
    setFatalError('')
    setPhase('running')
    setBatchDone(0)
    setBatchTotal(queueIndices.length)
    try {
      await streamCalendarDayGeneration(
        planDate,
        handleStreamEvent,
        planIndices?.length ? planIndices : undefined,
      )
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '生成失败'
      setFatalError(message)
      setPhase('error')
      genProgress.fail(message)
    }
  }, [handleStreamEvent, planDate, planIndices, queueIndices.length, genProgress])

  useEffect(() => {
    if (startedRef.current || queueIndices.length === 0) return
    startedRef.current = true
    startGeneration()
  }, [queueIndices.length, startGeneration])

  const activeItem = activeIndex != null ? items[activeIndex] : null
  const activeTopic = activeItem?.topic || ''

  const grouped = useMemo(() => {
    const map = new Map<string, { label: string; entries: { idx: number; item: CalendarPlanItem }[] }>()
    for (const idx of queueIndices) {
      const item = items[idx]
      if (!item) continue
      const key = item.subThemeLabel || item.subTheme || '其他'
      if (!map.has(key)) map.set(key, { label: key, entries: [] })
      map.get(key)!.entries.push({ idx, item })
    }
    return [...map.values()]
  }, [items, queueIndices])

  return (
    <div className="fixed inset-0 z-50 bg-warm-50/95 backdrop-blur-sm flex flex-col">
      <header className="shrink-0 border-b border-warm-200 bg-white px-6 py-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-lg font-bold text-ink-700">
            {dayjs(planDate).format('M 月 D 日')} · 内容生产台
          </div>
          <div className="text-sm text-ink-400 mt-0.5 flex flex-wrap gap-2 items-center">
            {weekdayLabel && <span className="text-coral-700">{weekdayLabel}</span>}
            <span>共 {stats.total} 篇 · 待生成 {stats.planned} · 已完成 {stats.generated}</span>
            {phase === 'running' && (
              <span className="text-morandi-600 tabular-nums">
                进度 {batchDone}/{batchTotal}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {phase === 'done' && (
            <button type="button" onClick={() => { onRefresh(); onClose() }} className="btn-primary text-sm">
              完成并关闭
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={phase === 'running'}
            className="btn-ghost text-sm"
            title={phase === 'running' ? '生成中请勿关闭' : undefined}
          >
            {phase === 'running' ? '生成中…' : '关闭'}
          </button>
        </div>
      </header>

      <div className="flex-1 min-h-0 grid grid-cols-12 gap-4 p-4 overflow-hidden">
        {/* 左：任务队列 */}
        <div className="col-span-3 min-h-0 flex flex-col rounded-2xl border border-warm-200 bg-white shadow-deep overflow-hidden">
          <div className="px-4 py-3 border-b border-warm-100 font-semibold text-sm text-ink-700 shrink-0">
            今日队列
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {grouped.map(group => (
              <div key={group.label}>
                <div className="text-xs font-medium text-morandi-600 mb-2 px-1">{group.label}</div>
                <div className="space-y-1.5">
                  {group.entries.map(({ idx, item }) => {
                    const st = taskStatus[idx] || item.status
                    const isActive = idx === activeIndex
                    return (
                      <div
                        key={idx}
                        className={`rounded-xl border px-3 py-2 text-sm transition ${
                          isActive ? 'border-coral-400 bg-coral-50 ring-1 ring-coral-200' :
                          st === 'done' || item.status === 'generated' ? 'border-emerald-200 bg-emerald-50/50' :
                          st === 'error' ? 'border-red-200 bg-red-50/50' :
                          'border-warm-100 bg-warm-50/80'
                        }`}
                      >
                        <div className="font-medium text-ink-700 line-clamp-2">{item.topic}</div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[11px] text-ink-400">{item.scheduledTime || '10:00'}</span>
                          <span className={`text-[11px] font-medium ${
                            st === 'running' ? 'text-coral-600' :
                            st === 'done' || item.status === 'generated' ? 'text-emerald-600' :
                            st === 'error' ? 'text-red-600' :
                            'text-ink-400'
                          }`}>
                            {st === 'running' ? '生成中' :
                             st === 'done' || item.status === 'generated' ? '已完成' :
                             st === 'error' ? '失败' : '排队中'}
                          </span>
                        </div>
                        {(taskNotes[idx]?.noteId || item.noteId) && (
                          <Link
                            to={`/app/create/result/${taskNotes[idx]?.noteId || item.noteId}`}
                            className="text-[11px] text-coral-700 hover:underline mt-1 inline-block"
                            onClick={e => e.stopPropagation()}
                          >
                            查看笔记 →
                          </Link>
                        )}
                        {taskErrors[idx] && (
                          <div className="text-[11px] text-red-600 mt-1 line-clamp-2">{taskErrors[idx]}</div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 中：进度 */}
        <div className="col-span-4 min-h-0 flex flex-col gap-3 overflow-y-auto">
          <GenerationProgress
            steps={NOTE_GENERATION_STEPS}
            activeStepIndex={genProgress.activeStepIndex}
            progressPercent={genProgress.progressPercent}
            elapsedSec={genProgress.elapsedSec}
            title={activeItem ? `正在生成 · ${activeTopic.slice(0, 20)}${activeTopic.length > 20 ? '…' : ''}` : '等待开始'}
            subtitle={liveStageLabel || (phase === 'running' ? '按排期主题生成完整笔记' : '—')}
            error={fatalError || undefined}
          />
          {phase === 'idle' && queueIndices.length > 0 && (
            <button type="button" onClick={startGeneration} className="btn-primary w-full">
              开始生成
            </button>
          )}
        </div>

        {/* 右：实时预览 */}
        <div className="col-span-5 min-h-0 overflow-y-auto">
          <GenerationLivePreview state={livePreview} topic={activeTopic} />
          {phase === 'done' && (
            <div className="mt-3 text-center text-sm text-emerald-600">
              当日队列已全部处理，可在左侧查看各篇笔记
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
