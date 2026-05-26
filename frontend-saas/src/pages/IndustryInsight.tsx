import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import dayjs from 'dayjs'
import api from '@/lib/api'
import { industryLabel, toInsightIndustryId } from '@/lib/constants'
import { useWorkContextStore } from '@/store/workContext'

interface Industry { id: string; canonical: string; label: string }
interface ReportRow {
  id: number
  industry: string
  industry_label: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  progress: number
  progress_msg: string
  created_at: string
  completed_at: string | null
  has_data: boolean
}

interface ReportDetail extends ReportRow {
  report_data: any
  error_message: string | null
}

export default function IndustryInsight() {
  const { industry: globalIndustry, hydrated, productName, personaName } = useWorkContextStore()
  const [industries, setIndustries] = useState<Industry[]>([])
  const [reports, setReports] = useState<ReportRow[]>([])
  const [selectedIndustry, setSelectedIndustry] = useState<string>('')
  const [includeCompetitors, setIncludeCompetitors] = useState(false)
  const [creating, setCreating] = useState(false)
  const [activeReport, setActiveReport] = useState<ReportDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  useEffect(() => {
    api.get('/industry-insight/industries').then(r => setIndustries(r.data.industries || []))
    fetchReports()
  }, [])

  // 默认跟随全局工作上下文中的行业
  useEffect(() => {
    if (!hydrated || industries.length === 0) return
    const mapped = toInsightIndustryId(globalIndustry)
    if (mapped && industries.some(i => i.id === mapped)) {
      setSelectedIndustry(mapped)
    } else if (!selectedIndustry && industries[0]) {
      setSelectedIndustry(industries[0].id)
    }
  }, [hydrated, globalIndustry, industries])

  // 轮询：如果有 pending/running 状态的报告，每 5 秒刷新
  useEffect(() => {
    const hasRunning = reports.some(r => r.status === 'pending' || r.status === 'running')
    if (!hasRunning) return
    const t = setInterval(fetchReports, 5000)
    return () => clearInterval(t)
  }, [reports])

  async function fetchReports() {
    const r = await api.get('/industry-insight/reports')
    setReports(r.data.reports || [])
  }

  async function createReport() {
    if (creating) return
    setCreating(true)
    try {
      const r = await api.post('/industry-insight/reports', {
        industry: selectedIndustry,
        sources: ['web', 'xhs'],
        includeCompetitors,
      })
      if (r.data?.success) {
        await fetchReports()
        setTimeout(() => openReport(r.data.reportId), 500)
      }
    } catch (e: any) {
      alert(e?.response?.data?.message || '创建任务失败')
    } finally {
      setCreating(false)
    }
  }

  async function openReport(id: number) {
    setLoadingDetail(true)
    try {
      const r = await api.get(`/industry-insight/reports/${id}`)
      setActiveReport(r.data.report)
    } catch (e: any) {
      alert(e?.response?.data?.message || '加载详情失败')
    } finally {
      setLoadingDetail(false)
    }
  }

  async function deleteReport(id: number) {
    if (!confirm('确定删除这份报告吗？')) return
    await api.delete(`/industry-insight/reports/${id}`)
    if (activeReport?.id === id) setActiveReport(null)
    fetchReports()
  }

  return (
    <div className="p-8 max-w-7xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-ink-700">🔭 行业洞察</h1>
        <p className="text-sm text-ink-400 mt-1">基于公开互联网数据 + AI 提炼，生成你所在行业的用户痛点 / 需求图谱 / 内容方向</p>
        {(globalIndustry || productName || personaName) && (
          <p className="text-xs text-ink-400 mt-2">
            已继承顶部全局上下文：
            {globalIndustry && <span className="text-ink-600"> {industryLabel(globalIndustry)}</span>}
            {productName && <span className="text-ink-600"> · 产品 {productName}</span>}
            {personaName && <span className="text-ink-600"> · 客户 {personaName}</span>}
            {globalIndustry && !toInsightIndustryId(globalIndustry) && (
              <span className="text-amber-600">（该行业暂无专属洞察，可用产品关键词 + AI 生成画像）</span>
            )}
          </p>
        )}
      </header>

      {/* 创建新任务 */}
      <section className="card mb-6">
        <div className="card-body">
          <h2 className="font-bold text-ink-700 mb-3">📥 新建洞察任务</h2>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs text-ink-500 block mb-1">选择行业</label>
              <select
                value={selectedIndustry}
                onChange={e => setSelectedIndustry(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-warm-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-coral-300"
              >
                {industries.map(ind => (
                  <option key={ind.id} value={ind.id}>{ind.label}</option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-sm text-ink-600 px-3 py-2">
              <input
                type="checkbox"
                checked={includeCompetitors}
                onChange={e => setIncludeCompetitors(e.target.checked)}
                className="rounded"
              />
              <span>引入我的竞品账号数据</span>
            </label>
            <button
              onClick={createReport}
              disabled={creating}
              className="btn-primary"
            >
              {creating ? '创建中…' : '🚀 生成洞察报告'}
            </button>
          </div>
          <p className="text-xs text-ink-400 mt-3">
            报告生成约需 2-5 分钟。生成期间可以在下方"任务列表"查看进度，或继续创作。
          </p>
        </div>
      </section>

      {/* 报告列表 + 详情 */}
      <div className="grid grid-cols-3 gap-6">
        <section className="card">
          <div className="card-body">
            <h2 className="font-bold text-ink-700 mb-3">📋 我的任务</h2>
            {reports.length === 0 ? (
              <div className="py-12 text-center text-ink-400">
                <div className="text-4xl mb-2">📭</div>
                <div className="text-sm">还没有洞察报告</div>
                <div className="text-xs mt-1">点击上方按钮创建你的第一份</div>
              </div>
            ) : (
              <ul className="space-y-2 max-h-[600px] overflow-auto pr-1">
                {reports.map(r => (
                  <li
                    key={r.id}
                    onClick={() => openReport(r.id)}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      activeReport?.id === r.id
                        ? 'border-coral-400 bg-coral-50'
                        : 'border-warm-100 hover:border-coral-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-ink-700 truncate">{r.industry_label}</div>
                        <div className="text-xs text-ink-400 mt-0.5">{dayjs(r.created_at).format('MM-DD HH:mm')}</div>
                      </div>
                      <StatusBadge status={r.status} progress={r.progress} />
                    </div>
                    {(r.status === 'pending' || r.status === 'running') && (
                      <div className="mt-2 h-1 bg-warm-100 rounded overflow-hidden">
                        <div
                          className="h-full bg-coral-gradient transition-all"
                          style={{ width: `${r.progress}%` }}
                        />
                      </div>
                    )}
                    {r.progress_msg && (r.status === 'pending' || r.status === 'running') && (
                      <div className="text-xs text-ink-400 mt-1 truncate">{r.progress_msg}</div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="col-span-2 card">
          <div className="card-body">
            {!activeReport && (
              <div className="py-20 text-center text-ink-400">
                <div className="text-5xl mb-3">📊</div>
                <div className="text-sm">从左侧选择一份报告查看详情</div>
              </div>
            )}
            {loadingDetail && (
              <div className="py-12 text-center text-ink-400">加载中…</div>
            )}
            {activeReport && !loadingDetail && (
              <ReportView report={activeReport} onDelete={() => deleteReport(activeReport.id)} />
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function StatusBadge({ status, progress }: { status: string; progress: number }) {
  if (status === 'completed') return <span className="text-xs px-2 py-0.5 rounded-full bg-morandi-100 text-morandi-700">✓ 完成</span>
  if (status === 'failed') return <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">✗ 失败</span>
  if (status === 'running') return <span className="text-xs px-2 py-0.5 rounded-full bg-coral-100 text-coral-700">{progress}%</span>
  return <span className="text-xs px-2 py-0.5 rounded-full bg-warm-100 text-ink-500">排队中</span>
}

function ReportView({ report, onDelete }: { report: ReportDetail; onDelete: () => void }) {
  if (report.status === 'pending' || report.status === 'running') {
    return (
      <div className="py-12 text-center">
        <div className="text-5xl mb-3">⏳</div>
        <div className="text-base font-medium text-ink-700">报告生成中…</div>
        <div className="text-sm text-ink-400 mt-2">{report.progress_msg || '正在搜索 + LLM 分析'}</div>
        <div className="mt-4 max-w-xs mx-auto h-2 bg-warm-100 rounded-full overflow-hidden">
          <div className="h-full bg-coral-gradient transition-all" style={{ width: `${report.progress}%` }} />
        </div>
        <div className="text-xs text-ink-400 mt-2">{report.progress}%</div>
      </div>
    )
  }
  if (report.status === 'failed') {
    return (
      <div className="py-12 text-center">
        <div className="text-5xl mb-3">❌</div>
        <div className="text-base font-medium text-ink-700">报告生成失败</div>
        <div className="text-sm text-red-600 mt-2 max-w-md mx-auto">{report.error_message || '未知错误'}</div>
        <button onClick={onDelete} className="btn-secondary text-sm mt-4">删除</button>
      </div>
    )
  }

  const data = report.report_data || {}
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-ink-700">{report.industry_label} · 用户洞察</h3>
          <div className="text-xs text-ink-400 mt-0.5">完成于 {report.completed_at ? dayjs(report.completed_at).format('YYYY-MM-DD HH:mm') : '—'}</div>
        </div>
        <button onClick={onDelete} className="text-xs text-ink-400 hover:text-red-600">删除</button>
      </div>

      <div className="space-y-5 text-sm leading-relaxed max-h-[600px] overflow-auto pr-2">
        {data.report_meta?.headline && (
          <div className="p-4 rounded-xl bg-coral-50 border border-coral-200">
            <div className="text-base font-bold text-coral-800">{data.report_meta.headline}</div>
            {data.report_meta?.primary_focus && (
              <div className="text-xs text-coral-600 mt-1">主线观察：{data.report_meta.primary_focus}</div>
            )}
            <Link
              to={`/app/create/express?topic=${encodeURIComponent(data.report_meta.primary_focus || data.report_meta.headline)}`}
              className="inline-block mt-3 text-xs btn-primary py-1.5 px-3"
            >
              用此方向创作 →
            </Link>
            {data.report_meta?.confidence_note && (
              <div className="text-xs text-ink-400 mt-1">置信度：{data.report_meta.confidence_level} · {data.report_meta.confidence_note}</div>
            )}
          </div>
        )}

        {/* 用户画像 */}
        {Array.isArray(data.user_segments) && data.user_segments.length > 0 && (
          <SectionWrap title="👥 用户画像">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {data.user_segments.map((s: any, i: number) => (
                <div key={i} className="p-3 rounded-xl border border-warm-200 bg-warm-50">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{s.icon || '👤'}</span>
                    <div className="font-bold text-ink-700">{s.segment_name}</div>
                    {s.size_estimate && <span className="text-xs px-2 py-0.5 rounded-full bg-coral-100 text-coral-700">{s.size_estimate}</span>}
                  </div>
                  <div className="text-xs text-ink-500 mt-2">{s.core_profile}</div>
                  {s.primary_motivation && <div className="text-xs text-ink-600 mt-2">🎯 动机：{s.primary_motivation}</div>}
                  {s.primary_barrier && <div className="text-xs text-ink-600">⛔ 障碍：{s.primary_barrier}</div>}
                  {s.decision_trigger && <div className="text-xs text-ink-600">⚡ 触发点：{s.decision_trigger}</div>}
                  {s.key_message && <div className="text-xs text-coral-700 mt-2 font-medium">💬 沟通点：{s.key_message}</div>}
                </div>
              ))}
            </div>
          </SectionWrap>
        )}

        {/* 用户原声 */}
        {Array.isArray(data.user_voice) && data.user_voice.length > 0 && (
          <SectionWrap title="🗣️ 用户原声">
            <div className="space-y-2">
              {data.user_voice.map((v: any, i: number) => (
                <div key={i} className="p-3 rounded-xl bg-warm-50 border-l-4 border-coral-300">
                  <div className="italic text-ink-700">"{v.quote}"</div>
                  <div className="text-xs text-ink-500 mt-1">
                    {v.context && <span>场景：{v.context}</span>}
                    {v.emotion_tag && <span className="ml-2">情绪：{v.emotion_tag}</span>}
                  </div>
                  {v.business_signal && <div className="text-xs text-coral-600 mt-1">💡 商业信号：{v.business_signal}</div>}
                </div>
              ))}
            </div>
          </SectionWrap>
        )}

        {/* 异议地图 */}
        {Array.isArray(data.objection_map) && data.objection_map.length > 0 && (
          <SectionWrap title="❓ 异议地图">
            <div className="space-y-2">
              {data.objection_map.map((o: any, i: number) => (
                <div key={i} className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium text-ink-700">{o.objection}</div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${o.severity==='high' ? 'bg-red-100 text-red-700' : o.severity==='medium' ? 'bg-amber-100 text-amber-700' : 'bg-warm-100 text-ink-500'}`}>
                      {o.severity}
                    </span>
                  </div>
                  {o.underlying_fear && <div className="text-xs text-ink-500 mt-1">底层担忧：{o.underlying_fear}</div>}
                  {o.response_strategy && <div className="text-xs text-morandi-700 mt-1">应对策略：{o.response_strategy}</div>}
                  {o.content_angle && <div className="text-xs text-coral-700 mt-1">📝 内容方向：{o.content_angle}</div>}
                </div>
              ))}
            </div>
          </SectionWrap>
        )}

        {/* 内容策略 */}
        {data.content_strategy?.high_priority_topics && (
          <SectionWrap title="🎯 内容策略">
            {data.content_strategy.strategic_principle && (
              <div className="text-ink-600 mb-3 p-3 rounded-xl bg-morandi-50">{data.content_strategy.strategic_principle}</div>
            )}
            {Array.isArray(data.content_strategy.high_priority_topics) && (
              <ul className="space-y-2">
                {data.content_strategy.high_priority_topics.map((t: any, i: number) => (
                  <li key={i} className="p-3 rounded-xl border border-warm-200">
                    {typeof t === 'string' ? t : (
                      <>
                        <div className="font-medium text-ink-700">{t.topic || t.title}</div>
                        {t.angle && <div className="text-xs text-ink-500 mt-1">角度：{t.angle}</div>}
                        {t.format && <div className="text-xs text-ink-500">形式：{t.format}</div>}
                        {t.rationale && <div className="text-xs text-coral-700 mt-1">{t.rationale}</div>}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </SectionWrap>
        )}

        {/* 信任地图 */}
        {data.trust_map && (
          <SectionWrap title="🛡️ 信任地图">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {Array.isArray(data.trust_map.trust_builders) && (
                <TrustCard title="✅ 信任建设" color="morandi" items={data.trust_map.trust_builders} />
              )}
              {Array.isArray(data.trust_map.trust_destroyers) && (
                <TrustCard title="🚫 信任破坏" color="red" items={data.trust_map.trust_destroyers} />
              )}
              {data.trust_map.credibility_gap && (
                <div className="p-3 rounded-xl border border-amber-200 bg-amber-50">
                  <div className="font-medium text-amber-800 mb-2">🔍 公信力差距</div>
                  <div className="text-xs text-ink-600">{data.trust_map.credibility_gap}</div>
                </div>
              )}
            </div>
          </SectionWrap>
        )}

        {/* 意外发现 */}
        {Array.isArray(data.surprise_findings) && data.surprise_findings.length > 0 && (
          <SectionWrap title="💡 意外发现">
            <div className="space-y-2">
              {data.surprise_findings.map((s: any, i: number) => (
                <div key={i} className="p-3 rounded-xl bg-coral-50 border border-coral-200">
                  <div className="font-medium text-ink-700">{s.finding}</div>
                  {s.evidence && <div className="text-xs text-ink-500 mt-1">证据：{s.evidence}</div>}
                  {s.strategic_implication && <div className="text-xs text-coral-700 mt-2">→ 策略含义：{s.strategic_implication}</div>}
                </div>
              ))}
            </div>
          </SectionWrap>
        )}

        {/* 战略建议 */}
        {data.strategic_recommendations && (
          <SectionWrap title="🚀 战略建议">
            {Array.isArray(data.strategic_recommendations.immediate_actions) && (
              <div className="mb-3">
                <div className="text-xs font-bold text-coral-600 mb-1">立即行动：</div>
                <ul className="space-y-1">
                  {data.strategic_recommendations.immediate_actions.map((a: any, i: number) => (
                    <li key={i} className="text-ink-600 pl-3 border-l-2 border-coral-300">{typeof a === 'string' ? a : JSON.stringify(a)}</li>
                  ))}
                </ul>
              </div>
            )}
            {Array.isArray(data.strategic_recommendations.medium_term_priorities) && (
              <div>
                <div className="text-xs font-bold text-morandi-600 mb-1">中期重点：</div>
                <ul className="space-y-1">
                  {data.strategic_recommendations.medium_term_priorities.map((a: any, i: number) => (
                    <li key={i} className="text-ink-600 pl-3 border-l-2 border-morandi-300">{typeof a === 'string' ? a : JSON.stringify(a)}</li>
                  ))}
                </ul>
              </div>
            )}
          </SectionWrap>
        )}

        <div className="text-xs text-ink-400 pt-3 border-t border-warm-100">
          数据源：{data.search_meta?.engine || '联网搜索'} · {data.search_meta?.web_results || 0} 个网页结果 · 生成日期 {data.generated_date}
        </div>
      </div>
    </div>
  )
}

function SectionWrap({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="font-bold text-ink-700 mb-3 text-base">{title}</h4>
      {children}
    </div>
  )
}

function TrustCard({ title, color, items }: { title: string; color: string; items: any[] }) {
  const bg = color === 'morandi' ? 'bg-morandi-50 border-morandi-200' : 'bg-red-50 border-red-200'
  const text = color === 'morandi' ? 'text-morandi-800' : 'text-red-800'
  return (
    <div className={`p-3 rounded-xl border ${bg}`}>
      <div className={`font-medium mb-2 ${text}`}>{title}</div>
      <ul className="space-y-1">
        {items.slice(0, 5).map((it, i) => (
          <li key={i} className="text-xs text-ink-600">{typeof it === 'string' ? it : (it.point || it.name || JSON.stringify(it))}</li>
        ))}
      </ul>
    </div>
  )
}

function ReportSection({ title, content }: { title: string; content: string }) {
  return (
    <div>
      <h4 className="font-bold text-ink-700 mb-2">{title}</h4>
      <p className="text-ink-600 whitespace-pre-wrap">{content}</p>
    </div>
  )
}

function ReportListSection({ title, items }: { title: string; items: any[] }) {
  return (
    <div>
      <h4 className="font-bold text-ink-700 mb-2">{title}</h4>
      <ul className="space-y-2">
        {items.map((it, i) => {
          if (typeof it === 'string') {
            return <li key={i} className="text-ink-600 pl-3 border-l-2 border-coral-200">{it}</li>
          }
          // 对象类型：try render { title, description } 之类的常见结构
          return (
            <li key={i} className="text-ink-600 pl-3 border-l-2 border-coral-200">
              {it.title && <div className="font-medium text-ink-700">{it.title}</div>}
              {it.description && <div className="text-xs text-ink-500 mt-0.5">{it.description}</div>}
              {!it.title && !it.description && (
                <pre className="text-xs whitespace-pre-wrap">{JSON.stringify(it, null, 2)}</pre>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
