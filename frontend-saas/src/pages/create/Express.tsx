import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '@/lib/api'
import GenerationProgress, { NOTE_GENERATION_STEPS, useSimulatedGenerationProgress } from '@/components/GenerationProgress'
import GenerationLivePreview from '@/components/GenerationLivePreview'
import NoteResultCard, { livePreviewToNote } from '@/components/NoteResultCard'
import {
  applyGenStreamEvent,
  createEmptyLivePreview,
  streamExpressGeneration,
  type GenStreamEvent,
  type LivePreviewState,
} from '@/lib/generationStream'
import { resolveLiveStageFromEvent } from '@/lib/liveStageLabel'
import { useWorkContextStore } from '@/store/workContext'
import ContextStalenessBanner from '@/components/ContextStalenessBanner'
import type { SaasNote } from '@/lib/types'

const SUGGESTIONS = [
  '今天看了 3 套学区房，有一套真的让我心动',
  '业主置换急售的房子要不要捡漏？',
  '这家月子餐我已经回购 3 次了',
  '我用了这款健身餐，瘦了 8 斤',
  '00 后买房第一套真实经历',
]

const STEP_IDS = NOTE_GENERATION_STEPS.map(s => s.id)

function stepProgressPercent(stepId: string, subRatio = 1) {
  const idx = STEP_IDS.indexOf(stepId)
  if (idx < 0) return 10
  return Math.round(((idx + subRatio) / STEP_IDS.length) * 96)
}

type Phase = 'idle' | 'generating' | 'success'

export default function CreateExpress() {
  const navigate = useNavigate()
  const { productAssetId, personaAssetId } = useWorkContextStore()
  const [params] = useSearchParams()
  const [topic, setTopic] = useState(params.get('topic') || '')
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState('')
  const [livePreview, setLivePreview] = useState<LivePreviewState>(createEmptyLivePreview())
  const [resultNote, setResultNote] = useState<SaasNote | null>(null)
  const [genWarnings, setGenWarnings] = useState<Array<{ code: string; message: string }>>([])
  const [liveStageLabel, setLiveStageLabel] = useState('')
  const genProgress = useSimulatedGenerationProgress(NOTE_GENERATION_STEPS, 600_000)

  useEffect(() => {
    const t = params.get('topic')
    if (t) setTopic(t)
  }, [params])

  const handleStreamEvent = useCallback((ev: GenStreamEvent) => {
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
    if (ev.type === 'image') {
      genProgress.jumpToStep('images')
    }
    if (ev.type === 'done') {
      genProgress.jumpToStep('save')
      genProgress.finish()
    }
    if (ev.type === 'error') {
      genProgress.fail(ev.message)
    }
  }, [genProgress])

  const handleGenerate = async () => {
    setError('')
    if (!topic.trim()) { setError('请告诉 AI 你想写什么'); return }

    setPhase('generating')
    setResultNote(null)
    setGenWarnings([])
    setLiveStageLabel('')
    setLivePreview({ ...createEmptyLivePreview(), phase: 'running' })
    genProgress.reset()
    genProgress.start()

    let noteId: string | number | undefined

    try {
      await streamExpressGeneration(
        { topic: topic.trim(), pageCount: 5, productAssetId, personaAssetId },
        (ev) => {
          handleStreamEvent(ev)
          if (ev.type === 'done') {
            noteId = ev.note?.noteId
            if (Array.isArray(ev.warnings) && ev.warnings.length) {
              setGenWarnings(ev.warnings.filter(w => w.level === 'warn'))
            }
          }
        },
      )
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '生成失败，请重试'
      setError(message)
      genProgress.fail(message)
      setLivePreview(prev => ({ ...prev, phase: 'error', error: message }))
      setPhase('idle')
      return
    }

    if (noteId == null) {
      setError('生成完成但未收到笔记 ID')
      genProgress.fail('生成完成但未收到笔记 ID')
      setPhase('idle')
      return
    }

    try {
      const { data } = await api.get(`/generate/notes/${noteId}`)
      setResultNote(data.note)
      setPhase('success')
    } catch {
      setResultNote(livePreviewToNote({
        ...livePreview,
        noteId,
        title: livePreview.title,
        content: livePreview.content,
        topics: livePreview.topics,
        pages: livePreview.pages.map(p => ({
          index: p.index,
          pageNo: p.pageNo,
          title: p.title,
          content: p.content,
          type: p.type,
          imageUrl: p.imageUrl,
        })),
      }, { id: Number(noteId), generationMode: 'express' }))
      setPhase('success')
    }
  }

  const resetForm = () => {
    setPhase('idle')
    setResultNote(null)
    setError('')
    genProgress.reset()
  }

  const wide = phase !== 'idle'

  return (
    <div className={`p-8 ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}>
      <header className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">⚡</span>
          <h1 className="text-2xl font-bold text-ink-700">极速模式</h1>
        </div>
        <p className="text-sm text-ink-400">
          {phase === 'generating' && '右侧随生成进度同步展示；完成后可单张重生成配图'}
          {phase === 'success' && '生成完成 · 右侧为最终笔记卡片，可逐张重生成配图'}
          {phase === 'idle' && '把脑子里冒出来的一句话告诉 AI，完整笔记通常 1～3 分钟'}
        </p>
      </header>

      <ContextStalenessBanner className="mb-6" />

      {phase === 'generating' && (
        <div className="grid lg:grid-cols-[minmax(280px,360px)_1fr] gap-6 items-start">
          <GenerationProgress
            steps={NOTE_GENERATION_STEPS}
            activeStepIndex={genProgress.activeStepIndex}
            progressPercent={genProgress.progressPercent}
            elapsedSec={genProgress.elapsedSec}
            title="极速模式 · 创作进行中"
            subtitle="左侧步骤 · 右侧实时预览"
            liveStageLabel={liveStageLabel}
            error={error || genProgress.error}
          />
          <GenerationLivePreview state={livePreview} topic={topic.trim()} />
        </div>
      )}

      {phase === 'success' && resultNote && (
        <div className="grid lg:grid-cols-[minmax(280px,360px)_1fr] gap-6 items-start">
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 space-y-3">
              <div className="font-semibold text-emerald-800 flex items-center gap-2">
                <span className="text-lg">✓</span> 生成成功
              </div>
              <p className="text-sm text-ink-600">笔记已保存，可在右侧预览并单张重生成配图。</p>
              {genWarnings.length > 0 && (
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 space-y-1">
                  {genWarnings.map(w => (
                    <div key={w.code}>⚠ {w.message}</div>
                  ))}
                </div>
              )}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate(`/app/create/result/${resultNote.id}`)}
                  className="btn-primary w-full"
                >
                  打开完整结果页 →
                </button>
                <button type="button" onClick={resetForm} className="btn-secondary w-full">
                  再写一篇
                </button>
              </div>
            </div>
            {resultNote.generationMeta?.formula?.displayName && (
              <div className="text-xs text-ink-500 px-1">
                公式：{resultNote.generationMeta.formula.displayName}
              </div>
            )}
          </div>
          <NoteResultCard
            note={resultNote}
            onNoteChange={setResultNote}
            headerTitle="生成结果"
            headerHint="标题、正文、配图一览 · 点击「重新生成」可单张换图"
          />
        </div>
      )}

      {phase === 'idle' && (
        <div className="card">
          <div className="card-body space-y-5">
            <div>
              <label className="label">你想写什么？</label>
              <textarea
                className="textarea min-h-[140px] text-base"
                placeholder="例：今天看了 3 套学区房，有一套真的让我心动"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                maxLength={120}
              />
              <div className="text-right text-xs text-ink-400 mt-1">{topic.length} / 120</div>
            </div>

            <div>
              <div className="text-sm text-ink-500 mb-2">没思路？随便用一个：</div>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTopic(s)}
                    className="tag hover:bg-coral-50 hover:text-coral-700 cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-warm-100">
              <div className="text-xs text-ink-400">⛽ 每次生成消耗 1 积分</div>
              <button onClick={handleGenerate} className="btn-primary">
                一句话生成笔记 →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
