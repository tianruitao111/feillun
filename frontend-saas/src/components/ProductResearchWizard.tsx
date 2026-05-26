import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/lib/api'
import { hasSaasIndustryInsight, industryLabel } from '@/lib/constants'

type Props = {
  productId: number
  productName: string
  industryId: string
  onPersonaDraft: (draft: any) => void
}

type InsightQuota = {
  limit: number
  used: number
  remaining: number
  allowed: boolean
}

export default function ProductResearchWizard({ productId, productName, industryId, onPersonaDraft }: Props) {
  const [step, setStep] = useState(1)
  const [keywords, setKeywords] = useState<string[]>([])
  const [keywordMeta, setKeywordMeta] = useState<any>(null)
  const [reportId, setReportId] = useState<number | null>(null)
  const [reportStatus, setReportStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [includeCompetitors, setIncludeCompetitors] = useState(true)
  const [quota, setQuota] = useState<InsightQuota | null>(null)
  const [researchMode, setResearchMode] = useState<'full' | 'light'>('full')

  const canInsight = hasSaasIndustryInsight(industryId)

  useEffect(() => {
    if (!productId) return
    setLoading(true)
    Promise.all([
      api.get(`/industry-insight/keywords/from-product/${productId}`),
      api.get('/assets/research/status', { params: { productAssetId: productId } }),
    ])
      .then(([kwRes, statusRes]) => {
        const m = kwRes.data.matrix
        setKeywords(m?.flatQueries || [])
        setKeywordMeta(m?.meta)
        if (statusRes.data?.quota) setQuota(statusRes.data.quota)
        if (!canInsight) setResearchMode('light')
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [productId, canInsight])

  useEffect(() => {
    if (!reportId || reportStatus === 'completed' || reportStatus === 'failed') return
    const t = setInterval(async () => {
      try {
        const r = await api.get(`/industry-insight/reports/${reportId}`)
        const st = r.data.report?.status
        setReportStatus(st)
        if (st === 'completed' || st === 'failed') clearInterval(t)
      } catch { /* ignore */ }
    }, 4000)
    return () => clearInterval(t)
  }, [reportId, reportStatus])

  const runInsight = async () => {
    setError('')
    if (quota && !quota.allowed) {
      setError(`本月行业洞察次数已用完（${quota.used}/${quota.limit}），可直接生成画像或升级套餐`)
      return
    }
    setLoading(true)
    try {
      const r = await api.post('/assets/research/insight', {
        productAssetId: productId,
        includeCompetitors,
        sources: ['web', 'xhs'],
        customQueries: keywords,
      })
      if (r.data.skipped) {
        setResearchMode(r.data.researchMode === 'light' ? 'light' : 'full')
        setStep(3)
        return
      }
      setReportId(r.data.reportId)
      setReportStatus('running')
      setStep(2)
      if (quota) {
        setQuota({
          ...quota,
          used: quota.used + 1,
          remaining: Math.max(0, quota.remaining - 1),
          allowed: quota.remaining - 1 > 0,
        })
      }
    } catch (e: any) {
      const code = e?.response?.data?.code
      if (code === 'INSIGHT_QUOTA_EXCEEDED' || code === 'INSIGHT_TIER_BLOCKED') {
        setError(e?.response?.data?.message || '洞察配额不足')
        setStep(3)
      } else {
        setError(e?.response?.data?.message || '创建洞察失败')
      }
    } finally {
      setLoading(false)
    }
  }

  const runPersona = async () => {
    setError('')
    setLoading(true)
    try {
      const r = await api.post('/assets/research/persona', {
        productAssetId: productId,
        insightReportId: reportId,
      })
      onPersonaDraft(r.data.draft)
      setStep(4)
    } catch (e: any) {
      setError(e?.response?.data?.message || '生成画像失败')
    } finally {
      setLoading(false)
    }
  }

  const quotaHint = quota
    ? quota.limit === 0
      ? '当前套餐不含行业洞察，将走轻量研究 + AI 生成画像'
      : `本月洞察配额：剩余 ${quota.remaining}/${quota.limit} 次`
    : null

  return (
    <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-4">
      <div>
        <div className="text-sm font-medium text-indigo-900">🔬 产品市场研究向导</div>
        <div className="text-xs text-ink-500 mt-0.5">
          基于「{productName}」· {industryLabel(industryId)}：关键词 → 行业洞察{canInsight ? '' : '（轻量：小红书+竞品）'} → 客户画像
        </div>
        {quotaHint && (
          <div className="text-xs text-indigo-700 mt-1">{quotaHint}</div>
        )}
      </div>

      <div className="flex gap-2 text-xs">
        {[1, 2, 3].map(n => (
          <span
            key={n}
            className={`px-2 py-0.5 rounded-full ${step >= n ? 'bg-indigo-200 text-indigo-800' : 'bg-white text-ink-400'}`}
          >
            {n === 1 ? '关键词' : n === 2 ? '洞察' : '画像'}
          </span>
        ))}
      </div>

      {step === 1 && (
        <div className="space-y-3">
          <div className="text-xs text-ink-600">
            已从产品档案生成 {keywords.length} 条搜索词
            {keywordMeta?.productSpecificQueryCount != null && (
              <span> · 其中 {keywordMeta.productSpecificQueryCount} 条含产品特征词</span>
            )}
            {keywordMeta?.serviceRegion && (
              <span> · 已注入地域词「{keywordMeta.serviceRegion}」</span>
            )}
          </div>
          <textarea
            className="textarea text-xs font-mono"
            rows={5}
            value={keywords.join('\n')}
            onChange={e => setKeywords(e.target.value.split('\n').map(s => s.trim()).filter(Boolean))}
          />
          {canInsight && (
            <label className="flex items-center gap-2 text-xs text-ink-600">
              <input type="checkbox" checked={includeCompetitors} onChange={e => setIncludeCompetitors(e.target.checked)} />
              引入我的小红书竞品账号数据（建议开启）
            </label>
          )}
          {!canInsight && (
            <div className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              生活方式行业走轻量研究：抓取小红书实时语料 + 竞品笔记/评论，不跑完整行业洞察报告。
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary text-sm"
              disabled={loading || keywords.length === 0}
              onClick={canInsight ? runInsight : () => { setResearchMode('light'); setStep(3) }}
            >
              {canInsight
                ? (loading ? '创建中…' : quota && !quota.allowed ? '配额已用完，跳过洞察' : '下一步：跑行业洞察')
                : '跳过洞察，轻量研究生成画像'}
            </button>
            <Link to="/app/competitor" className="btn-secondary text-sm">管理竞品账号</Link>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3 text-sm">
          <div className="text-ink-600">
            洞察任务 #{reportId} · 状态：{reportStatus === 'completed' ? '✅ 完成' : reportStatus === 'failed' ? '❌ 失败' : '⏳ 生成中（约 2-5 分钟）'}
          </div>
          {reportStatus === 'completed' && (
            <button type="button" className="btn-primary text-sm" onClick={() => setStep(3)}>下一步：生成客户画像</button>
          )}
          {reportStatus !== 'completed' && reportStatus !== 'failed' && (
            <div className="text-xs text-ink-400">可关闭此窗口，完成后回来点「生成画像」</div>
          )}
          {reportStatus === 'running' && (
            <button type="button" className="btn-secondary text-sm" onClick={() => setStep(3)} disabled>等待洞察完成…</button>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="space-y-3">
          <div className="text-xs text-ink-600">
            {researchMode === 'light'
              ? '将结合产品档案 + 小红书语料 + 竞品评论提炼结构化痛点。'
              : reportStatus === 'completed'
                ? '洞察已完成，AI 将结合产品 + 洞察 + 竞品提炼结构化痛点。'
                : canInsight && reportId
                  ? '洞察尚未完成，仍将尝试使用已有数据 + 产品信息生成（质量可能略低）。'
                  : '将基于产品档案与行业预设生成画像。'}
          </div>
          <button type="button" className="btn-primary text-sm w-full justify-center" disabled={loading} onClick={runPersona}>
            {loading ? 'AI 分析中…' : '✨ 生成客户画像草稿'}
          </button>
        </div>
      )}

      {step === 4 && (
        <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2">
          画像草稿已填入下方表单，请核对痛点卡片后保存。
        </div>
      )}

      {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>}
    </div>
  )
}
