import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import GenerationLivePreview from '@/components/GenerationLivePreview'
import NoteResultCard, { livePreviewToNote } from '@/components/NoteResultCard'
import GenerationProgress, { NOTE_GENERATION_STEPS, useSimulatedGenerationProgress } from '@/components/GenerationProgress'
import {
  applyGenStreamEvent,
  createEmptyLivePreview,
  streamBatchGeneration,
  type BatchStreamEvent,
  type GenStreamEvent,
  type LivePreviewState,
} from '@/lib/generationStream'
import { resolveLiveStageFromEvent } from '@/lib/liveStageLabel'
import { useWorkContextStore } from '@/store/workContext'
import { useUserStore } from '@/store/user'
import type { SaasNote } from '@/lib/types'

type BatchMode = 'express' | 'guided'
type Phase = 'idle' | 'running' | 'done'

interface TaskRow {
  id: string
  topic: string
}

interface TaskResult {
  index: number
  topic: string
  ok: boolean
  noteId?: number
  title?: string
  error?: string
}

let rowSeq = 0
function newRow(): TaskRow {
  return { id: `t-${++rowSeq}`, topic: '' }
}

const STEP_IDS = NOTE_GENERATION_STEPS.map(s => s.id)

function stepProgressPercent(stepId: string, subRatio = 1) {
  const idx = STEP_IDS.indexOf(stepId)
  if (idx < 0) return 10
  return Math.round(((idx + subRatio) / STEP_IDS.length) * 96)
}

export default function CreateBatch() {
  const navigate = useNavigate()
  const user = useUserStore(s => s.user)
  const tier = user?.subscriptionTier || 'free'
  const canGuided = ['basic', 'pro', 'flagship'].includes(tier)

  const { industry, productAssetId, personaAssetId } = useWorkContextStore()
  const [mode, setMode] = useState<BatchMode>('express')
  const [rows, setRows] = useState<TaskRow[]>([newRow(), newRow(), newRow()])
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState('')
  const [activeTaskIndex, setActiveTaskIndex] = useState(0)
  const [taskTotal, setTaskTotal] = useState(0)
  const [results, setResults] = useState<TaskResult[]>([])
  const [livePreview, setLivePreview] = useState<LivePreviewState>(createEmptyLivePreview())
  const [resultNote, setResultNote] = useState<SaasNote | null>(null)
  const [liveStageLabel, setLiveStageLabel] = useState('')
  const [importText, setImportText] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [retryingIndex, setRetryingIndex] = useState<number | null>(null)
  const genProgress = useSimulatedGenerationProgress(NOTE_GENERATION_STEPS, 600_000)

  const validTopics = useMemo(
    () => rows.map(r => r.topic.trim()).filter(Boolean),
    [rows],
  )
  const creditPer = mode === 'guided' ? 2 : 1
  const totalCredits = validTopics.length * creditPer

  const updateRow = (id: string, topic: string) => {
    setRows(prev => prev.map(r => (r.id === id ? { ...r, topic } : r)))
  }

  const addRow = () => {
    if (rows.length >= 20) return
    setRows(prev => [...prev, newRow()])
  }

  const removeRow = (id: string) => {
    setRows(prev => (prev.length <= 1 ? prev : prev.filter(r => r.id !== id)))
  }

  const handleStreamEvent = useCallback((ev: BatchStreamEvent) => {
    if (ev.type === 'batch_start') {
      setTaskTotal(ev.total)
      setActiveTaskIndex(0)
      setResults([])
      genProgress.reset()
      genProgress.start()
      setLivePreview({ ...createEmptyLivePreview(), phase: 'running' })
      return
    }

    if (ev.type === 'task_start') {
      setActiveTaskIndex(ev.index)
      setLivePreview({ ...createEmptyLivePreview(), phase: 'running' })
      genProgress.reset()
      genProgress.start()
      return
    }

    if ('taskIndex' in ev || ev.type === 'step' || ev.type === 'title' || ev.type === 'content' || ev.type === 'image' || ev.type === 'image_progress') {
      setLivePreview(prev => applyGenStreamEvent(prev, ev as GenStreamEvent))

      const g = ev as GenStreamEvent
      const stage = resolveLiveStageFromEvent(g)
      if (stage) setLiveStageLabel(stage)
      if (g.type === 'step') {
        genProgress.jumpToStep(g.step)
        if (g.status === 'done') genProgress.bumpProgress(stepProgressPercent(g.step))
      }
      if (g.type === 'title') {
        genProgress.jumpToStep('title')
        genProgress.bumpProgress(stepProgressPercent('title', 1))
      }
      if (g.type === 'content') {
        genProgress.jumpToStep('notes')
        genProgress.bumpProgress(stepProgressPercent('notes', 1))
      }
      if (g.type === 'image_progress') {
        genProgress.jumpToStep('images')
        const total = g.total || 1
        genProgress.bumpProgress(stepProgressPercent('images', Math.min((g.current || 0) / total, 0.95)))
      }
      if (g.type === 'done') {
        genProgress.jumpToStep('save')
        genProgress.finish()
        if (g.note?.noteId) {
          setResultNote(livePreviewToNote({
            ...livePreview,
            noteId: g.note.noteId,
            title: g.note.title || livePreview.title,
            content: g.note.content || livePreview.content,
            pages: livePreview.pages,
          }, { generationMode: mode }))
        }
      }
    }

    if (ev.type === 'task_done') {
      setResults(prev => [...prev, {
        index: ev.index,
        topic: ev.topic,
        ok: true,
        noteId: Number(ev.note?.noteId),
        title: ev.note?.title,
      }])
    }

    if (ev.type === 'task_error') {
      setResults(prev => [...prev, {
        index: ev.index,
        topic: ev.topic,
        ok: false,
        error: ev.message,
      }])
    }

    if (ev.type === 'batch_done') {
      genProgress.finish()
      setPhase('done')
    }

    if (ev.type === 'error') {
      setError(ev.message)
      genProgress.fail(ev.message)
      setLivePreview(prev => ({ ...prev, phase: 'error', error: ev.message }))
      setPhase('idle')
    }
  }, [genProgress, livePreview, mode])

  const applyImport = () => {
    const lines = importText
      .split(/\n/)
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 20)
    if (lines.length === 0) return
    setRows(lines.map(topic => ({ id: newRow().id, topic })))
    setShowImport(false)
    setImportText('')
  }

  const retryTask = async (task: TaskResult) => {
    if (!task.topic.trim()) return
    setRetryingIndex(task.index)
    setError('')
    setLiveStageLabel('')
    setPhase('running')
    setResultNote(null)
    try {
      await streamBatchGeneration({
        mode,
        tasks: [{ topic: task.topic.trim() }],
        productAssetId,
        personaAssetId,
        industry: mode === 'guided' ? (industry || undefined) : undefined,
      }, (ev) => {
        handleStreamEvent(ev)
        if (ev.type === 'task_done') {
          setResults(prev => prev.map(r => r.index === task.index ? {
            ...r,
            ok: true,
            noteId: Number(ev.note?.noteId),
            title: ev.note?.title,
            error: undefined,
          } : r))
        }
        if (ev.type === 'task_error') {
          setResults(prev => prev.map(r => r.index === task.index ? {
            ...r,
            ok: false,
            error: ev.message,
          } : r))
        }
      })
      setPhase('done')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '重试失败')
      setPhase('done')
    } finally {
      setRetryingIndex(null)
    }
  }

  const handleStart = async () => {
    setError('')
    if (validTopics.length === 0) {
      setError('请至少填写一个主题')
      return
    }
    if (mode === 'guided' && !canGuided) {
      setError('当前套餐不支持指引模式批量，请升级或切换极速模式')
      return
    }
    if (mode === 'guided' && !industry) {
      setError('指引模式需先在顶部设定行业')
      return
    }

    setPhase('running')
    setResultNote(null)
    setResults([])
    setLiveStageLabel('')

    try {
      await streamBatchGeneration({
        mode,
        tasks: validTopics.map(topic => ({ topic })),
        productAssetId,
        personaAssetId,
        industry: mode === 'guided' ? (industry || undefined) : undefined,
      }, handleStreamEvent)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '批量生成失败'
      setError(message)
      setPhase('idle')
    }
  }

  const wide = phase !== 'idle'

  return (
    <div className={`p-8 ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}>
      <header className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">📦</span>
          <h1 className="text-2xl font-bold text-ink-700">批量生成</h1>
        </div>
        <p className="text-sm text-ink-400">
          一次添加多个主题，逐篇生成完整笔记（配图 + 文案），支持极速与指引两种模式
        </p>
      </header>

      {phase === 'running' && (
        <div className="grid lg:grid-cols-[minmax(280px,360px)_1fr] gap-6 items-start mb-8">
          <div className="space-y-4">
            <GenerationProgress
              steps={NOTE_GENERATION_STEPS}
              activeStepIndex={genProgress.activeStepIndex}
              progressPercent={genProgress.progressPercent}
              elapsedSec={genProgress.elapsedSec}
              title={`批量生成 · 第 ${activeTaskIndex + 1}/${taskTotal || validTopics.length} 篇`}
              subtitle="左侧进度 · 右侧当前篇实时预览"
              liveStageLabel={liveStageLabel}
              error={error || genProgress.error}
            />
            {results.length > 0 && (
              <div className="rounded-xl border border-warm-200 bg-white p-3 text-xs space-y-1 max-h-40 overflow-y-auto">
                {results.map(r => (
                  <div key={r.index} className={r.ok ? 'text-emerald-700' : 'text-coral-600'}>
                    {r.ok ? '✓' : '✗'} {r.topic.slice(0, 24)}{r.topic.length > 24 ? '…' : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
          {resultNote ? (
            <NoteResultCard note={resultNote} onNoteChange={setResultNote} headerTitle="当前篇预览" />
          ) : (
            <GenerationLivePreview state={livePreview} topic={rows[activeTaskIndex]?.topic} />
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="mb-8 space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5">
            <div className="font-semibold text-emerald-800 mb-2">✓ 批量生成完成</div>
            <p className="text-sm text-ink-600">
              成功 {results.filter(r => r.ok).length} 篇，失败 {results.filter(r => !r.ok).length} 篇
            </p>
            <button type="button" onClick={() => { setPhase('idle'); setResults([]) }} className="btn-secondary mt-3 text-sm">
              再来一批
            </button>
          </div>
          <div className="space-y-2">
            {results.map(r => (
              <div key={r.index} className="card">
                <div className="card-body flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-ink-700 truncate">{r.title || r.topic}</div>
                    <div className="text-xs text-ink-400 mt-0.5">{r.ok ? '生成成功' : r.error}</div>
                  </div>
                  {r.ok && r.noteId ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/app/create/result/${r.noteId}`)}
                      className="btn-primary text-sm shrink-0"
                    >
                      查看 →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => retryTask(r)}
                      disabled={retryingIndex === r.index}
                      className="btn-secondary text-sm shrink-0"
                    >
                      {retryingIndex === r.index ? '重试中…' : '重试'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === 'idle' && (
        <div className="space-y-5">
          <div className="card">
            <div className="card-body space-y-4">
              <div>
                <label className="label">生成模式</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('express')}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border ${mode === 'express' ? 'border-coral-400 bg-coral-50 text-coral-800' : 'border-warm-200 text-ink-500'}`}
                  >
                    ⚡ 极速（1 积分/篇）
                  </button>
                  <button
                    type="button"
                    onClick={() => canGuided && setMode('guided')}
                    disabled={!canGuided}
                    className={`px-4 py-2 rounded-xl text-sm font-medium border ${mode === 'guided' ? 'border-violet-400 bg-violet-50 text-violet-800' : 'border-warm-200 text-ink-500'} disabled:opacity-50`}
                  >
                    🧬 指引（2 积分/篇）
                  </button>
                </div>
                {mode === 'guided' && (
                  <p className="text-xs text-ink-400 mt-2">
                    将使用顶部全局行业 + 产品/画像 DNA · 未设定行业请到 <Link to="/app/assets" className="underline">资产中心</Link>
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label !mb-0">主题列表（最多 20 篇）</label>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => setShowImport(v => !v)} className="text-xs text-ink-500 hover:text-coral-600">
                      {showImport ? '收起导入' : '批量粘贴导入'}
                    </button>
                    <button type="button" onClick={addRow} disabled={rows.length >= 20} className="text-xs text-coral-600 hover:underline">
                      ＋ 添加一行
                    </button>
                  </div>
                </div>
                {showImport && (
                  <div className="mb-3 p-3 rounded-xl bg-warm-50 border border-warm-200 space-y-2">
                    <textarea
                      className="textarea text-sm min-h-[100px]"
                      placeholder="每行一个主题，最多 20 行&#10;例：&#10;海淀学区房真实踩盘&#10;业主置换急售要不要捡漏"
                      value={importText}
                      onChange={e => setImportText(e.target.value)}
                    />
                    <button type="button" onClick={applyImport} className="btn-secondary text-sm">导入到列表</button>
                  </div>
                )}
                <div className="space-y-2">
                  {rows.map((row, i) => (
                    <div key={row.id} className="flex gap-2">
                      <span className="text-xs text-ink-400 w-6 pt-3 shrink-0">{i + 1}</span>
                      <input
                        className="input flex-1"
                        placeholder="这篇笔记想写什么？"
                        value={row.topic}
                        onChange={e => updateRow(row.id, e.target.value)}
                        maxLength={120}
                      />
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        disabled={rows.length <= 1}
                        className="btn-ghost text-xs text-ink-400 shrink-0"
                      >
                        删除
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-warm-100">
                <div className="text-xs text-ink-400">
                  共 {validTopics.length} 篇 · 预计消耗 {totalCredits} 积分
                </div>
                <button onClick={handleStart} className="btn-primary">
                  开始批量生成 →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
