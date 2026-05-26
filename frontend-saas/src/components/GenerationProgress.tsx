import { useCallback, useEffect, useRef, useState } from 'react'

export interface GenerationStep {
  id: string
  label: string
  hint: string
  /** 相对耗时权重，用于模拟进度 */
  weight: number
}

/** 四模式共用：与后端 saasGenerateService 管线对齐 */
export const NOTE_GENERATION_STEPS: GenerationStep[] = [
  { id: 'formula', label: '匹配爆款公式', hint: '根据主题、行业选对内容结构与子主题', weight: 8 },
  { id: 'outline', label: '生成内容大纲', hint: 'AI 规划每一页讲什么、信息密度与节奏', weight: 34 },
  { id: 'title', label: '撰写标题与话题', hint: '提炼有钩子的小红书标题和话题标签', weight: 12 },
  { id: 'notes', label: '撰写正文分页', hint: '按大纲写出口语化、可发布的分页正文', weight: 32 },
  { id: 'images', label: '生成配图', hint: '逐页生成封面与正文配图（与内部版同一套 imageService）', weight: 22 },
  { id: 'save', label: '保存笔记', hint: '写入你的笔记库，可在结果页编辑采纳', weight: 4 },
]

export const BY_REF_GENERATION_STEPS: GenerationStep[] = [
  { id: 'vision', label: '分析参考封面', hint: '视觉模型提取封面风格 DNA（上传图时）', weight: 12 },
  ...NOTE_GENERATION_STEPS,
]

export const TOPIC_BANK_GENERATION_STEPS: GenerationStep[] = [
  { id: 'context', label: '加载行业与资产', hint: '读取顶部工作上下文中的产品与画像', weight: 10 },
  { id: 'topics', label: 'AI 批量生成选题', hint: '按子主题为选题库补充差异化题目', weight: 75 },
  { id: 'save', label: '写入选题库', hint: '去重后保存，供日历一键排满优先取用', weight: 15 },
]

function buildStepThresholds(steps: GenerationStep[]) {
  const total = steps.reduce((s, x) => s + x.weight, 0) || 1
  let acc = 0
  return steps.map(step => {
    acc += step.weight / total
    return acc
  })
}

export function useSimulatedGenerationProgress(
  steps: GenerationStep[],
  estimatedMs = 150_000,
) {
  const thresholds = useRef(buildStepThresholds(steps)).current
  const [running, setRunning] = useState(false)
  const [activeStepIndex, setActiveStepIndex] = useState(0)
  const [progressPercent, setProgressPercent] = useState(0)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [error, setError] = useState('')
  const timerRef = useRef<number | null>(null)
  const startedAtRef = useRef(0)

  const clearTimer = () => {
    if (timerRef.current != null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const reset = useCallback(() => {
    clearTimer()
    setRunning(false)
    setActiveStepIndex(0)
    setProgressPercent(0)
    setElapsedSec(0)
    setError('')
  }, [])

  const start = useCallback(() => {
    clearTimer()
    setError('')
    setRunning(true)
    setActiveStepIndex(0)
    setProgressPercent(2)
    setElapsedSec(0)
    startedAtRef.current = Date.now()

    timerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAtRef.current
      const sec = Math.floor(elapsed / 1000)
      setElapsedSec(sec)

      // 进度最高停在 92%，等 API 返回后再 finish
      const ratio = Math.min(elapsed / estimatedMs, 0.92)
      setProgressPercent(Math.round(ratio * 100))

      let idx = 0
      for (let i = 0; i < thresholds.length; i++) {
        if (ratio >= thresholds[i] * 0.85) idx = i + 1
      }
      setActiveStepIndex(Math.min(idx, steps.length - 1))
    }, 400)
  }, [estimatedMs, steps.length, thresholds])

  const finish = useCallback(() => {
    clearTimer()
    setActiveStepIndex(steps.length - 1)
    setProgressPercent(100)
    setRunning(false)
  }, [steps.length])

  const fail = useCallback((message?: string) => {
    clearTimer()
    setRunning(false)
    if (message) setError(message)
  }, [])

  const jumpToStep = useCallback((stepId: string) => {
    const idx = steps.findIndex(s => s.id === stepId)
    if (idx >= 0) setActiveStepIndex(idx)
  }, [steps])

  const bumpProgress = useCallback((pct: number) => {
    setProgressPercent(prev => Math.max(prev, Math.min(pct, 99)))
  }, [])

  useEffect(() => () => clearTimer(), [])

  return {
    running,
    activeStepIndex,
    progressPercent,
    elapsedSec,
    error,
    start,
    finish,
    fail,
    reset,
    jumpToStep,
    bumpProgress,
  }
}

function formatElapsed(sec: number) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return m > 0 ? `${m} 分 ${s.toString().padStart(2, '0')} 秒` : `${s} 秒`
}

interface GenerationProgressProps {
  steps: GenerationStep[]
  activeStepIndex: number
  progressPercent: number
  elapsedSec: number
  title?: string
  subtitle?: string
  /** SSE 推送的真实阶段文案，优先于 steps[activeStepIndex].label */
  liveStageLabel?: string
  error?: string
}

export default function GenerationProgress({
  steps,
  activeStepIndex,
  progressPercent,
  elapsedSec,
  title = 'AI 正在创作中',
  subtitle = '完整生成通常需要 1～3 分钟，请保持页面打开',
  liveStageLabel,
  error,
}: GenerationProgressProps) {
  const current = steps[activeStepIndex] || steps[0]
  const stageLabel = liveStageLabel || current?.label || '处理中'

  return (
    <div className="rounded-2xl border border-coral-200 bg-gradient-to-br from-coral-50/80 to-warm-50 p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-ink-700 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-coral-500 animate-pulse" />
            {title}
          </div>
          <div className="text-xs text-ink-500 mt-1">{subtitle}</div>
        </div>
        <div className="text-xs text-ink-400 whitespace-nowrap pt-0.5">
          已用时 {formatElapsed(elapsedSec)}
        </div>
      </div>

      <div>
        <div className="flex justify-between text-xs text-ink-500 mb-1.5">
          <span>{stageLabel}</span>
          <span>{progressPercent}%</span>
        </div>
        <div className="h-2 rounded-full bg-warm-200 overflow-hidden">
          <div
            className="h-full bg-coral-gradient transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        {current?.hint && (
          <div className="text-xs text-ink-400 mt-2">{current.hint}</div>
        )}
      </div>

      <ol className="space-y-2">
        {steps.map((step, i) => {
          const done = i < activeStepIndex || (i === activeStepIndex && progressPercent >= 100)
          const active = i === activeStepIndex && progressPercent < 100
          return (
            <li
              key={step.id}
              className={`flex items-start gap-2.5 text-sm rounded-lg px-2 py-1.5 transition ${
                active ? 'bg-white/70 border border-coral-100' : ''
              }`}
            >
              <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full grid place-items-center text-xs ${
                done ? 'bg-emerald-100 text-emerald-700' :
                active ? 'bg-coral-100 text-coral-700' :
                'bg-warm-100 text-ink-300'
              }`}>
                {done ? '✓' : active ? '…' : i + 1}
              </span>
              <div className="min-w-0">
                <div className={`font-medium ${done || active ? 'text-ink-700' : 'text-ink-400'}`}>
                  {step.label}
                </div>
                {(active || done) && (
                  <div className="text-xs text-ink-400 mt-0.5">{step.hint}</div>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      {error && (
        <div className="text-sm text-coral-700 bg-coral-50 border border-coral-200 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}
    </div>
  )
}
