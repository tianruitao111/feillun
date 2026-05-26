import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '@/lib/api'
import GenerationProgress, { NOTE_GENERATION_STEPS, useSimulatedGenerationProgress } from '@/components/GenerationProgress'
import GenerationLivePreview from '@/components/GenerationLivePreview'
import NoteResultCard, { livePreviewToNote } from '@/components/NoteResultCard'
import {
  applyGenStreamEvent,
  createEmptyLivePreview,
  streamGuidedGeneration,
  type GenStreamEvent,
  type LivePreviewState,
} from '@/lib/generationStream'
import { INDUSTRY_OPTIONS, industryLabel } from '@/lib/constants'
import { resolveLiveStageFromEvent } from '@/lib/liveStageLabel'
import { useWorkContextStore } from '@/store/workContext'
import type { SaasNote } from '@/lib/types'

interface SaasFormula {
  formulaId: string
  ctId: string
  ctLabel: string
  displayName: string
  shortDesc: string
  subThemes: { id: string; label: string }[]
  emotions: string[]
}

const WORD_COUNT_OPTIONS = [
  { id: 'short',  label: '短', range: '150-250 字', hint: '快读型，重要点突出' },
  { id: 'medium', label: '中', range: '300-450 字', hint: '标准型，信息均衡' },
  { id: 'long',   label: '长', range: '500-700 字', hint: '深度型，干货充足' },
]

const PAGE_COUNT_OPTIONS = [
  { id: 0, label: '智能', hint: 'AI 自选 4-7 页' },
  { id: 3, label: '3 页' },
  { id: 4, label: '4 页' },
  { id: 5, label: '5 页' },
  { id: 6, label: '6 页' },
  { id: 8, label: '8 页' },
  { id: 10, label: '10 页' },
]

const STEP_IDS = NOTE_GENERATION_STEPS.map(s => s.id)

function stepProgressPercent(stepId: string, subRatio = 1) {
  const idx = STEP_IDS.indexOf(stepId)
  if (idx < 0) return 10
  return Math.round(((idx + subRatio) / STEP_IDS.length) * 96)
}

type Phase = 'idle' | 'generating' | 'success'

export default function CreateGuided() {
  const navigate = useNavigate()
  const {
    industry, productAssetId, personaAssetId, productName, personaName, hydrated,
  } = useWorkContextStore()
  const [topic, setTopic] = useState('')
  const [formulaId, setFormulaId] = useState<string>('')
  const [wordCount, setWordCount] = useState<string>('')
  const [pageCount, setPageCount] = useState<number>(0)
  const [formulas, setFormulas] = useState<SaasFormula[]>([])
  const [loadingFormulas, setLoadingFormulas] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState('')
  const [livePreview, setLivePreview] = useState<LivePreviewState>(createEmptyLivePreview())
  const [resultNote, setResultNote] = useState<SaasNote | null>(null)
  const [liveStageLabel, setLiveStageLabel] = useState('')
  const genProgress = useSimulatedGenerationProgress(NOTE_GENERATION_STEPS, 600_000)

  useEffect(() => {
    if (!hydrated || !industry) {
      setFormulas([])
      setFormulaId('')
      return
    }
    setLoadingFormulas(true)
    setFormulaId('')
    api.get(`/formulas/by-industry?industry=${industry}`)
      .then(r => setFormulas(r.data.formulas || []))
      .catch(err => {
        setError('公式列表加载失败：' + (err?.response?.data?.message || err.message))
        setFormulas([])
      })
      .finally(() => setLoadingFormulas(false))
  }, [industry, hydrated])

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
    if (!topic.trim()) { setError('请填写主题'); return }
    if (!industry) { setError('请先在页面顶部设定行业（全局工作上下文）'); return }

    const body: Record<string, unknown> = {
      productAssetId,
      personaAssetId,
      topic: topic.trim(),
      industry,
    }
    if (formulaId) body.formulaId = formulaId
    if (wordCount) body.wordCount = wordCount
    if (pageCount > 0) body.pageCount = pageCount

    setPhase('generating')
    setResultNote(null)
    setLiveStageLabel('')
    setLivePreview({ ...createEmptyLivePreview(), phase: 'running' })
    genProgress.reset()
    genProgress.start()

    let noteId: string | number | undefined

    try {
      await streamGuidedGeneration(body, (ev) => {
        handleStreamEvent(ev)
        if (ev.type === 'done') noteId = ev.note?.noteId
      })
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
      setPhase('idle')
      return
    }

    try {
      const { data } = await api.get(`/generate/notes/${noteId}`)
      setResultNote(data.note)
      setPhase('success')
    } catch {
      setResultNote(livePreviewToNote({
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
      }, { id: Number(noteId), generationMode: 'guided' }))
      setPhase('success')
    }
  }

  const resetForm = () => {
    setPhase('idle')
    setResultNote(null)
    setError('')
    genProgress.reset()
  }

  const groupedFormulas = formulas.reduce<Record<string, SaasFormula[]>>((acc, f) => {
    if (!acc[f.ctLabel]) acc[f.ctLabel] = []
    acc[f.ctLabel].push(f)
    return acc
  }, {})

  const selectedFormula = formulas.find(f => f.formulaId === formulaId) || null
  const wide = phase !== 'idle'
  const formDisabled = phase === 'generating'

  return (
    <div className={`p-8 ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}>
      <header className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">🧬</span>
          <h1 className="text-2xl font-bold text-ink-700">指引模式</h1>
        </div>
        <p className="text-sm text-ink-400">
          {phase === 'generating' && '右侧小红书式预览随生成进度更新'}
          {phase === 'success' && '生成完成 · 可单张重生成配图'}
          {phase === 'idle' && '行业 / 产品 / 客户已在顶部设定；选公式、字数、页数和主题即可'}
        </p>
      </header>

      {phase === 'generating' && (
        <div className="grid lg:grid-cols-[minmax(280px,360px)_1fr] gap-6 items-start mb-6">
          <GenerationProgress
            steps={NOTE_GENERATION_STEPS}
            activeStepIndex={genProgress.activeStepIndex}
            progressPercent={genProgress.progressPercent}
            elapsedSec={genProgress.elapsedSec}
            title="指引模式 · 创作进行中"
            subtitle="左侧步骤 · 右侧实时预览"
            liveStageLabel={liveStageLabel}
            error={error || genProgress.error}
          />
          <GenerationLivePreview state={livePreview} topic={topic.trim()} />
        </div>
      )}

      {phase === 'success' && resultNote && (
        <div className="grid lg:grid-cols-[minmax(280px,360px)_1fr] gap-6 items-start mb-6">
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-5 space-y-3">
              <div className="font-semibold text-emerald-800 flex items-center gap-2">
                <span className="text-lg">✓</span> 生成成功
              </div>
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => navigate(`/app/create/result/${resultNote.id}`)} className="btn-primary w-full">
                  打开完整结果页 →
                </button>
                <button type="button" onClick={resetForm} className="btn-secondary w-full">再写一篇</button>
              </div>
            </div>
          </div>
          <NoteResultCard note={resultNote} onNoteChange={setResultNote} headerTitle="生成结果" />
        </div>
      )}

      {phase === 'idle' && (
        <div className="space-y-5">
          <div className="card">
            <div className="card-body space-y-5">
              <div className="p-3 rounded-xl bg-warm-50 border border-warm-100 text-sm">
                <div className="text-xs text-ink-400 mb-1">继承顶部「当前上下文」</div>
                <div className="flex flex-wrap gap-2 text-ink-700">
                  <span>{INDUSTRY_OPTIONS.find(o => o.id === industry)?.emoji || '🏷️'} {industryLabel(industry)}</span>
                  <span className="text-ink-300">|</span>
                  <span>产品：{productName || '未选'}</span>
                  <span className="text-ink-300">|</span>
                  <span>客户：{personaName || '未选'}</span>
                </div>
                {(!industry || !productAssetId) && (
                  <p className="text-xs text-coral-600 mt-2">请先在页面顶部完成「切换上下文」，或到 <Link to="/app/assets" className="underline">资产中心</Link> 创建档案</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="label !mb-0">① 选爆款公式</label>
                  {selectedFormula && (
                    <button onClick={() => setFormulaId('')} className="text-xs text-coral-600 hover:underline">清除 ✕</button>
                  )}
                </div>
                {!industry ? (
                  <div className="p-4 rounded-xl bg-warm-50 text-sm text-ink-400 text-center">请先在页面顶部设定行业</div>
                ) : loadingFormulas ? (
                  <div className="p-4 rounded-xl bg-warm-50 text-sm text-ink-500 text-center">正在加载该行业的爆款公式…</div>
                ) : formulas.length === 0 ? (
                  <div className="p-4 rounded-xl bg-warm-50 text-sm text-ink-500 text-center">这个行业暂时还没沉淀出专属公式，AI 会用通用公式生成</div>
                ) : (
                  <div className="space-y-3 max-h-72 overflow-auto pr-1">
                    {Object.entries(groupedFormulas).map(([ctLabel, list]) => (
                      <div key={ctLabel}>
                        <div className="text-xs font-medium text-ink-500 mb-1.5">{ctLabel}（{list.length}）</div>
                        <div className="grid grid-cols-2 gap-2">
                          {list.map(f => (
                            <button
                              key={f.formulaId}
                              type="button"
                              onClick={() => setFormulaId(formulaId === f.formulaId ? '' : f.formulaId)}
                              className={`px-3 py-2 rounded-lg border text-left transition ${
                                formulaId === f.formulaId ? 'border-coral-400 bg-coral-50' : 'border-warm-200 hover:border-warm-300'
                              }`}
                            >
                              <div className={`text-sm font-medium ${formulaId === f.formulaId ? 'text-coral-700' : 'text-ink-700'}`}>{f.displayName}</div>
                              <div className="text-xs text-ink-400 mt-0.5 line-clamp-2">{f.shortDesc}</div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="label">② 想写什么主题？</label>
                <textarea
                  className="textarea"
                  placeholder="例：海淀某重点小学学区房，业主置换急售真实案例"
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                />
              </div>

              <div>
                <label className="label">③ 想要多长？（可选）</label>
                <div className="grid grid-cols-3 gap-2">
                  {WORD_COUNT_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setWordCount(wordCount === opt.id ? '' : opt.id)}
                      className={`px-3 py-3 rounded-xl border text-left transition ${
                        wordCount === opt.id ? 'border-coral-400 bg-coral-50' : 'border-warm-200 hover:border-warm-300'
                      }`}
                    >
                      <div className={`font-medium text-sm ${wordCount === opt.id ? 'text-coral-700' : 'text-ink-700'}`}>{opt.label} · {opt.range}</div>
                      <div className="text-xs text-ink-400 mt-0.5">{opt.hint}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">④ 想要几页？</label>
                <div className="flex gap-2 flex-wrap">
                  {PAGE_COUNT_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPageCount(opt.id)}
                      className={`flex-1 min-w-[70px] py-2 rounded-lg border text-sm transition ${
                        pageCount === opt.id ? 'border-coral-400 bg-coral-50 text-coral-700' : 'border-warm-200 text-ink-600'
                      }`}
                    >{opt.label}</button>
                  ))}
                </div>
              </div>

              {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>}

              <div className="flex items-center justify-between pt-2 border-t border-warm-100">
                <div className="text-xs text-ink-400">⛽ 消耗 2 积分</div>
                <button onClick={handleGenerate} disabled={formDisabled} className="btn-primary">
                  AI 按我的配置写一篇 →
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <h3 className="font-bold text-ink-700 mb-2 flex items-center gap-2"><span>🎯</span> 本次生成将使用</h3>
              <ul className="text-sm text-ink-600 space-y-1">
                <li>{industry ? '✓' : '○'} 行业：{industryLabel(industry)}</li>
                <li>{selectedFormula ? '✓' : '○'} 公式：{selectedFormula ? selectedFormula.displayName : '自动配对'}</li>
                <li>{productAssetId ? '✓' : '○'} 产品 DNA：{productName || '不注入'}</li>
                <li>{personaAssetId ? '✓' : '○'} 画像 DNA：{personaName || '不注入'}</li>
                <li>{wordCount ? '✓' : '○'} 字数：{wordCount ? WORD_COUNT_OPTIONS.find(o => o.id === wordCount)?.range : 'AI 智能'}</li>
                <li>{pageCount > 0 ? '✓' : '○'} 页数：{pageCount > 0 ? pageCount + ' 页' : 'AI 智能'}</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
