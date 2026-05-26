/**
 * SaaS 选题库面板（v6.8）
 * 子主题储量 + AI 生成 + 手动添加 + 加入日历
 */
import { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import api, { generateRequestConfig } from '@/lib/api'
import GenerationProgress, { NOTE_GENERATION_STEPS, TOPIC_BANK_GENERATION_STEPS, useSimulatedGenerationProgress } from '@/components/GenerationProgress'
import { runWithGenerationProgressSimple } from '@/lib/runGeneration'
import { industryLabel } from '@/lib/constants'
import { useWorkContextStore } from '@/store/workContext'

interface SubTheme { id: string; label: string; emoji: string }
interface TopicRow {
  id: number
  sub_theme_id: string
  topic: string
  status: string
  source: string
  quality_score: number
  created_at: string
}
interface SubThemeStat {
  subThemeId: string
  unused: number
  reserved: number
  used: number
  total: number
}

export default function TopicBankPanel({
  selectedDate,
  onAddedToCalendar,
}: {
  selectedDate: string
  onAddedToCalendar?: () => void
}) {
  const { industry, productAssetId, personaAssetId } = useWorkContextStore()
  const [subThemes, setSubThemes] = useState<SubTheme[]>([])
  const [stats, setStats] = useState<SubThemeStat[]>([])
  const [topics, setTopics] = useState<TopicRow[]>([])
  const [filterSubTheme, setFilterSubTheme] = useState('')
  const [filterStatus, setFilterStatus] = useState('unused')
  const [loading, setLoading] = useState(true)

  const [showGenerate, setShowGenerate] = useState(false)
  const [genSubTheme, setGenSubTheme] = useState('dry_checklist')
  const [genCount, setGenCount] = useState(15)
  const [generating, setGenerating] = useState(false)

  const [showAdd, setShowAdd] = useState(false)
  const [addTopic, setAddTopic] = useState('')
  const [addSubTheme, setAddSubTheme] = useState('experience_share')

  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const topicGenProgress = useSimulatedGenerationProgress(TOPIC_BANK_GENERATION_STEPS, 120_000)

  const load = async () => {
    if (!industry) { setLoading(false); return }
    setLoading(true)
    try {
      const [stRes, statsRes, listRes] = await Promise.all([
        api.get('/sub-themes'),
        api.get('/topic-bank/stats', { params: { industry } }),
        api.get('/topic-bank/list', {
          params: {
            industry,
            subTheme: filterSubTheme || undefined,
            status: filterStatus,
            pageSize: 80,
          },
        }),
      ])
      setSubThemes(stRes.data.subThemes || [])
      setStats(statsRes.data.stats || [])
      setTopics(listRes.data.topics || [])
    } catch (e: any) {
      setErr(e?.response?.data?.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [industry, filterSubTheme, filterStatus])

  const subLabel = (id: string) => subThemes.find(s => s.id === id)?.label || id

  const handleGenerate = async () => {
    if (!industry) { setErr('请先在顶部设定行业'); return }
    setGenerating(true)
    setErr('')
    const result = await runWithGenerationProgressSimple(
      topicGenProgress,
      async () => {
        const { data } = await api.post('/topic-bank/generate', {
          industry, subTheme: genSubTheme, count: genCount,
          productAssetId, personaAssetId,
        }, generateRequestConfig)
        return data
      },
      data => data?.success !== false,
    )
    setGenerating(false)
    if (result.ok) {
      setMsg(result.data.skipped ? result.data.message : `成功生成 ${result.data.inserted} 条选题`)
      setShowGenerate(false)
      load()
    } else {
      setErr(result.message)
    }
  }

  const handleWarmup = async () => {
    if (!industry) return
    setBusy('warmup')
    setErr('')
    try {
      const r = await api.post('/topic-bank/warmup-all', {
        industry, productAssetId, personaAssetId,
      })
      setMsg(`预热完成，共补货 ${r.data.totalInserted} 条（${r.data.warmed} 个子主题）`)
      load()
    } catch (e: any) {
      setErr(e?.response?.data?.message || '预热失败')
    } finally {
      setBusy('')
    }
  }

  const handleImportAssets = async () => {
    if (!industry) return
    setBusy('import')
    try {
      const r = await api.post('/topic-bank/import-from-assets', {
        industry, productAssetId, personaAssetId,
      })
      setMsg(r.data.message || `导入 ${r.data.inserted} 条`)
      load()
    } catch (e: any) {
      setErr(e?.response?.data?.message || '导入失败')
    } finally {
      setBusy('')
    }
  }

  const handleAddManual = async () => {
    if (!addTopic.trim()) return
    try {
      await api.post('/topic-bank/add', {
        industry, subTheme: addSubTheme, topic: addTopic.trim(),
      })
      setShowAdd(false)
      setAddTopic('')
      setMsg('已添加')
      load()
    } catch (e: any) {
      setErr(e?.response?.data?.message || '添加失败')
    }
  }

  const handleAddToCalendar = async (row: TopicRow) => {
    try {
      await api.post('/topic-bank/add-to-calendar', {
        date: selectedDate,
        topicBankId: row.id,
        productAssetId,
        personaAssetId,
      })
      setMsg(`已加入 ${dayjs(selectedDate).format('M月D日')} 排期`)
      onAddedToCalendar?.()
      load()
    } catch (e: any) {
      setErr(e?.response?.data?.message || '加入日历失败')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除这条选题？')) return
    await api.delete(`/topic-bank/${id}`)
    load()
  }

  const statFor = (id: string) => stats.find(s => s.subThemeId === id)

  if (!industry) {
    return (
      <div className="card"><div className="card-body text-center py-16 text-ink-400">
        请先在顶部「切换上下文」设定行业，再管理选题库
      </div></div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink-700">📚 内容选题库</h2>
          <p className="text-sm text-ink-400 mt-0.5">
            {industryLabel(industry)} · 按子主题管理可复用选题，一键排满时优先从这里取
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setShowAdd(true)} className="btn-secondary text-sm">＋ 手动添加</button>
          <button onClick={handleImportAssets} disabled={busy === 'import'} className="btn-secondary text-sm">
            {busy === 'import' ? '导入中…' : '📥 从资产导入'}
          </button>
          <button onClick={() => setShowGenerate(true)} className="btn-primary text-sm">✨ AI 生成选题</button>
          <button onClick={handleWarmup} disabled={busy === 'warmup'} className="btn-secondary text-sm">
            {busy === 'warmup' ? '预热中…' : '🔥 低储量预热'}
          </button>
        </div>
      </div>

      {(msg || err) && (
        <div className={`text-sm px-3 py-2 rounded-lg ${err ? 'bg-coral-50 text-coral-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {err || msg}
          <button className="float-right opacity-60" onClick={() => { setMsg(''); setErr('') }}>×</button>
        </div>
      )}

      {/* 子主题储量 */}
      <section className="card">
        <div className="card-body">
          <h3 className="text-sm font-bold text-ink-700 mb-3">子主题储量（可用 / 总计）</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2">
            {subThemes.slice(0, 15).map(st => {
              const s = statFor(st.id)
              const unused = s?.unused || 0
              const total = s?.total || 0
              const low = unused < 5
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setFilterSubTheme(filterSubTheme === st.id ? '' : st.id)}
                  className={`p-2.5 rounded-xl border text-left text-xs transition ${
                    filterSubTheme === st.id ? 'border-coral-400 bg-coral-50' :
                    low ? 'border-amber-200 bg-amber-50/50' : 'border-warm-100 hover:border-warm-200'
                  }`}
                >
                  <div className="font-medium text-ink-700 truncate">{st.emoji} {st.label}</div>
                  <div className={`mt-1 ${low ? 'text-amber-600' : 'text-ink-500'}`}>
                    {unused} 可用 · {total} 总计
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* 筛选 + 列表 */}
      <section className="card">
        <div className="card-body">
          <div className="flex flex-wrap gap-2 mb-4">
            {['unused', 'reserved', 'used', 'all'].map(st => (
              <button key={st} onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-lg text-xs border ${
                  filterStatus === st ? 'border-coral-400 bg-coral-50 text-coral-700' : 'border-warm-200 text-ink-500'
                }`}>
                {st === 'unused' ? '未使用' : st === 'reserved' ? '已排期' : st === 'used' ? '已生成' : '全部'}
              </button>
            ))}
            {filterSubTheme && (
              <span className="text-xs text-ink-400 self-center">
                筛选：{subLabel(filterSubTheme)}
                <button className="ml-1 text-coral-600" onClick={() => setFilterSubTheme('')}>清除</button>
              </span>
            )}
          </div>

          {loading ? (
            <div className="py-12 text-center text-ink-400">加载中…</div>
          ) : topics.length === 0 ? (
            <div className="py-12 text-center">
              <div className="text-4xl mb-2">📝</div>
              <p className="text-sm text-ink-400 mb-3">还没有选题，点「AI 生成选题」开始储备</p>
              <button onClick={() => setShowGenerate(true)} className="btn-primary text-sm">✨ 立即生成</button>
            </div>
          ) : (
            <div className="space-y-2 max-h-[480px] overflow-y-auto">
              {topics.map(row => (
                <div key={row.id} className="flex items-start gap-3 p-3 rounded-xl border border-warm-100 hover:border-warm-200">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-ink-700">{row.topic}</div>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      <span className="text-xs text-morandi-600">{subLabel(row.sub_theme_id)}</span>
                      <span className="text-xs text-ink-400">{row.source === 'ai' ? 'AI' : row.source === 'manual' ? '手动' : row.source}</span>
                      <span className={`text-xs px-1.5 rounded ${
                        row.status === 'unused' ? 'bg-emerald-50 text-emerald-700' :
                        row.status === 'reserved' ? 'bg-amber-50 text-amber-700' : 'bg-warm-100 text-ink-500'
                      }`}>{row.status === 'unused' ? '可用' : row.status === 'reserved' ? '已排期' : '已用'}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {row.status === 'unused' && (
                      <button onClick={() => handleAddToCalendar(row)} className="btn-ghost text-xs text-coral-600">
                        加入 {dayjs(selectedDate).format('M/D')}
                      </button>
                    )}
                    <button onClick={() => handleDelete(row.id)} className="btn-ghost text-xs text-ink-400">删除</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {showGenerate && (
        <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center p-4">
          <div className="card w-full max-w-md">
            <div className="card-body space-y-4">
              <h3 className="font-bold text-ink-700">✨ AI 批量生成选题</h3>
              {generating ? (
                <GenerationProgress
                  steps={TOPIC_BANK_GENERATION_STEPS}
                  activeStepIndex={topicGenProgress.activeStepIndex}
                  progressPercent={topicGenProgress.progressPercent}
                  elapsedSec={topicGenProgress.elapsedSec}
                  title="选题库 · 批量生成中"
                  subtitle={`正在为「${subLabel(genSubTheme)}」补充 ${genCount} 条选题`}
                  error={err}
                />
              ) : (
              <>
              <div>
                <label className="label">子主题类型</label>
                <select className="input" value={genSubTheme} onChange={e => setGenSubTheme(e.target.value)}>
                  {subThemes.map(st => (
                    <option key={st.id} value={st.id}>{st.emoji} {st.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">生成数量</label>
                <div className="flex gap-2">
                  {[10, 15, 20].map(n => (
                    <button key={n} onClick={() => setGenCount(n)}
                      className={`flex-1 py-2 rounded-lg border text-sm ${genCount === n ? 'border-coral-400 bg-coral-50' : 'border-warm-200'}`}>
                      {n} 条
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-ink-400">会结合顶部全局上下文中的产品 + 客户档案生成</p>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowGenerate(false)} className="btn-secondary">取消</button>
                <button onClick={handleGenerate} disabled={generating} className="btn-primary">
                  开始生成
                </button>
              </div>
              </>
              )}
            </div>
          </div>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center p-4">
          <div className="card w-full max-w-md">
            <div className="card-body space-y-4">
              <h3 className="font-bold text-ink-700">手动添加选题</h3>
              <div>
                <label className="label">子主题</label>
                <select className="input" value={addSubTheme} onChange={e => setAddSubTheme(e.target.value)}>
                  {subThemes.map(st => (
                    <option key={st.id} value={st.id}>{st.emoji} {st.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">选题（12-25 字方向，不是完整标题）</label>
                <textarea className="textarea" rows={2} value={addTopic} onChange={e => setAddTopic(e.target.value)} />
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowAdd(false)} className="btn-secondary">取消</button>
                <button onClick={handleAddManual} className="btn-primary">保存</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
