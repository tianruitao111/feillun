import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { generateRequestConfig } from '@/lib/api'
import GenerationProgress, { NOTE_GENERATION_STEPS, useSimulatedGenerationProgress } from '@/components/GenerationProgress'
import { runWithGenerationProgress } from '@/lib/runGeneration'
import { useUserStore } from '@/store/user'
import { useWorkContextStore } from '@/store/workContext'

interface CompetitorAccount {
  id: number
  nickname: string
  avatar: string
  description: string
  account_id: string
  account_url: string
  industry: string | null
  followers: number
  notes_count: number
  last_refreshed_at: string | null
  refresh_status: string
  refresh_progress: number
  refresh_message: string
  created_at: string
}

interface CompetitorNote {
  note_id: string
  title: string
  cover_url: string
  content: string
  like_count: number
  collect_count: number
  comment_count: number
  topics: any[]
  isHot: boolean
}

interface DistillJob {
  id: number
  competitor_account_id: number
  status: 'pending' | 'running' | 'completed' | 'failed'
  progress: number
  progress_msg: string
  note_count: number
  formula_count: number
  cover_style_count: number
  error_message: string | null
  created_at: string
  completed_at: string | null
}

interface DistillFormula {
  formula_id: string
  display_name: string
  short_desc: string
  industry_id: string | null
  use_count: number
}

const TIER_LABELS: Record<string, string> = {
  free: '免费版', basic: '基础版', pro: '专业版', flagship: '旗舰版',
}

export default function CompetitorPage() {
  const navigate = useNavigate()
  const user = useUserStore(s => s.user)
  const [accounts, setAccounts] = useState<CompetitorAccount[]>([])
  const [selected, setSelected] = useState<CompetitorAccount | null>(null)
  const [notes, setNotes] = useState<CompetitorNote[]>([])
  const [loading, setLoading] = useState(false)
  const [notesLoading, setNotesLoading] = useState(false)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [tierInfo, setTierInfo] = useState<{ currentLimit: number; limits: Record<string, number> } | null>(null)
  const [error, setError] = useState('')
  const [imitatingNoteId, setImitatingNoteId] = useState<string | null>(null)
  const genProgress = useSimulatedGenerationProgress(NOTE_GENERATION_STEPS)

  // v6.7 P2-1：批量沉淀
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([])
  const [distillJobs, setDistillJobs] = useState<DistillJob[]>([])
  const [showDistillDialog, setShowDistillDialog] = useState(false)
  const [activeJobId, setActiveJobId] = useState<number | null>(null)
  const [pageTab, setPageTab] = useState<'monitor' | 'formulas'>('monitor')
  const [myFormulas, setMyFormulas] = useState<DistillFormula[]>([])
  const [formulasLoading, setFormulasLoading] = useState(false)

  const toggleNoteSelected = (id: string) => {
    setSelectedNoteIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id)
      : prev.length >= 20 ? prev
      : [...prev, id]
    )
  }

  const loadDistillJobs = () => {
    api.get('/competitor/distill/jobs').then(r => setDistillJobs(r.data.jobs || [])).catch(() => {})
  }
  useEffect(() => { loadDistillJobs() }, [])

  const loadMyFormulas = () => {
    setFormulasLoading(true)
    api.get('/competitor/distill/formulas')
      .then(r => setMyFormulas(r.data.formulas || []))
      .catch(() => setMyFormulas([]))
      .finally(() => setFormulasLoading(false))
  }

  useEffect(() => {
    if (pageTab === 'formulas') loadMyFormulas()
  }, [pageTab])

  // 轮询正在运行的沉淀任务
  useEffect(() => {
    const runningJob = distillJobs.find(j => j.status === 'pending' || j.status === 'running')
    if (!runningJob) return
    setActiveJobId(runningJob.id)
    const t = setInterval(loadDistillJobs, 3000)
    return () => clearInterval(t)
  }, [distillJobs.length])

  const startDistill = async () => {
    if (!selected || selectedNoteIds.length === 0) return
    try {
      const r = await api.post(`/competitor/${selected.id}/distill`, { noteIds: selectedNoteIds })
      setActiveJobId(r.data.jobId)
      setShowDistillDialog(false)
      setSelectedNoteIds([])
      loadDistillJobs()
    } catch (e: any) {
      setError(e?.response?.data?.message || '创建沉淀任务失败')
    }
  }

  useEffect(() => {
    loadAccounts()
    api.get('/competitor/tier-limits').then(r => setTierInfo(r.data)).catch(() => {})
  }, [])

  const loadAccounts = async () => {
    setLoading(true)
    try {
      const r = await api.get('/competitor')
      setAccounts(r.data.accounts || [])
    } catch (e: any) {
      setError(e?.response?.data?.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  const loadNotes = async (acc: CompetitorAccount) => {
    setSelected(acc)
    setNotesLoading(true)
    try {
      const r = await api.get(`/competitor/${acc.id}/notes?sort=liked_desc&limit=50`)
      setNotes(r.data.notes || [])
    } catch (e: any) {
      setError(e?.response?.data?.message || '加载笔记失败')
    } finally {
      setNotesLoading(false)
    }
  }

  const refresh = async (acc: CompetitorAccount) => {
    try {
      await api.post(`/competitor/${acc.id}/refresh`)
      await loadAccounts()
      // 启动轮询进度
      pollRefreshStatus(acc.id)
    } catch (e: any) {
      setError(e?.response?.data?.message || '触发刷新失败')
    }
  }

  const pollRefreshStatus = (id: number) => {
    const timer = setInterval(async () => {
      try {
        const r = await api.get(`/competitor/${id}/refresh-status`)
        const s = r.data.status
        if (s.refresh_status !== 'running') {
          clearInterval(timer)
          loadAccounts()
          if (selected?.id === id) loadNotes(selected!)
        } else {
          setAccounts(prev => prev.map(a => a.id === id ? { ...a, ...s } : a))
        }
      } catch {
        clearInterval(timer)
      }
    }, 3000)
  }

  const removeAccount = async (acc: CompetitorAccount) => {
    if (!confirm(`确认删除竞品账号 @${acc.nickname}？已抓取的笔记缓存不会被删除。`)) return
    try {
      await api.delete(`/competitor/${acc.id}`)
      if (selected?.id === acc.id) setSelected(null)
      loadAccounts()
    } catch (e: any) {
      setError(e?.response?.data?.message || '删除失败')
    }
  }

  const imitateNote = async (note: CompetitorNote) => {
    if (!selected) return
    setError('')
    setImitatingNoteId(note.note_id)
    const result = await runWithGenerationProgress(genProgress, async () => {
      const { data } = await api.post(`/competitor/${selected.id}/notes/${note.note_id}/imitate`, {
        pageCount: 5,
      }, generateRequestConfig)
      return data
    })
    setImitatingNoteId(null)
    if (result.ok) {
      navigate(`/app/create/result/${result.data.note!.noteId}`)
    } else {
      setError(result.message)
    }
  }

  const currentLimit = tierInfo?.currentLimit ?? 0
  const canAdd = accounts.length < currentLimit

  return (
    <div className="p-8 max-w-7xl">
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-700">🎯 竞品监控</h1>
          <p className="text-sm text-ink-400 mt-1">
            盯住对手账号，自动采集爆款笔记，一键仿写成你的人设版本
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-ink-400 mb-1">
            {user?.subscriptionTier && TIER_LABELS[user.subscriptionTier]} · 已绑 {accounts.length} / {currentLimit} 个
          </div>
          {canAdd ? (
            <button onClick={() => setShowAddDialog(true)} className="btn-primary">
              + 添加竞品账号
            </button>
          ) : currentLimit === 0 ? (
            <button onClick={() => navigate('/app/subscribe')} className="btn-primary">
              升级解锁竞品监控
            </button>
          ) : (
            <button onClick={() => navigate('/app/subscribe')} className="btn-secondary" title={`当前套餐最多 ${currentLimit} 个，升级解锁更多`}>
              已达上限，升级套餐
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-coral-50 text-coral-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-coral-500">✕</button>
        </div>
      )}

      <div className="flex gap-2 mb-6 p-1 bg-warm-100 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setPageTab('monitor')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${pageTab === 'monitor' ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'}`}
        >
          竞品监控
        </button>
        <button
          type="button"
          onClick={() => setPageTab('formulas')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${pageTab === 'formulas' ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'}`}
        >
          我的公式库 {myFormulas.length > 0 && `(${myFormulas.length})`}
        </button>
      </div>

      {pageTab === 'formulas' && (
        <MyFormulasPanel
          formulas={myFormulas}
          loading={formulasLoading}
          onRefresh={loadMyFormulas}
          onDeleted={loadMyFormulas}
        />
      )}

      {pageTab === 'monitor' && currentLimit === 0 && (
        <div className="mb-6 p-5 rounded-2xl bg-gradient-to-r from-purple-50 to-coral-50 border border-purple-200">
          <div className="flex items-start gap-4">
            <div className="text-3xl">🔒</div>
            <div className="flex-1">
              <div className="font-medium text-ink-700">竞品监控是付费功能</div>
              <p className="text-sm text-ink-500 mt-1">
                免费版不包含竞品监控。基础版 / 专业版 / 旗舰版可分别绑 1 / 5 / 20 个竞品账号，
                后台每天定期采集对方爆款笔记，再用 AI 一键改写成你的版本。
              </p>
              <button onClick={() => navigate('/app/subscribe')} className="btn-primary mt-3">查看套餐</button>
            </div>
          </div>
        </div>
      )}

      {/* 主体：左竞品列表 + 右笔记列表 */}
      {pageTab === 'monitor' && (
      <div className="grid grid-cols-12 gap-6">
        {/* 左侧：竞品账号列表 */}
        <aside className="col-span-12 md:col-span-4 space-y-3">
          <div className="text-sm font-medium text-ink-500 px-1">竞品账号</div>
          {loading && <div className="text-sm text-ink-400 p-4">加载中…</div>}
          {!loading && accounts.length === 0 && currentLimit > 0 && (
            <div className="card">
              <div className="card-body text-sm text-ink-400 text-center py-8">
                还没添加竞品账号<br />
                <button onClick={() => setShowAddDialog(true)} className="text-coral-600 hover:underline mt-2">
                  + 添加第一个 →
                </button>
              </div>
            </div>
          )}
          {accounts.map(acc => (
            <div
              key={acc.id}
              onClick={() => loadNotes(acc)}
              className={`card cursor-pointer transition ${
                selected?.id === acc.id ? 'ring-2 ring-coral-300' : 'hover:shadow-warm'
              }`}
            >
              <div className="card-body py-3 px-4">
                <div className="flex items-start gap-3">
                  <img
                    src={acc.avatar || '/avatar-default.png'}
                    alt=""
                    className="w-10 h-10 rounded-full bg-warm-100 object-cover flex-shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-ink-700 truncate">{acc.nickname || '未命名'}</div>
                    <div className="text-xs text-ink-400 mt-0.5 truncate">
                      粉丝 {acc.followers} · 笔记 {acc.notes_count}
                    </div>
                    {acc.refresh_status === 'running' && (
                      <div className="mt-2">
                        <div className="text-xs text-coral-600 mb-1">{acc.refresh_message}</div>
                        <div className="h-1 bg-warm-100 rounded overflow-hidden">
                          <div className="h-full bg-coral-gradient transition-all" style={{ width: `${acc.refresh_progress}%` }} />
                        </div>
                      </div>
                    )}
                    {acc.refresh_status === 'error' && (
                      <div className="mt-1 text-xs text-coral-600">⚠️ {acc.refresh_message}</div>
                    )}
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); refresh(acc) }}
                        disabled={acc.refresh_status === 'running'}
                        className="text-xs px-2 py-1 rounded bg-coral-50 text-coral-600 hover:bg-coral-100 disabled:opacity-40"
                      >
                        {acc.refresh_status === 'running' ? '抓取中' : (acc.last_refreshed_at ? '增量刷新' : '初次抓取')}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); removeAccount(acc) }}
                        className="text-xs px-2 py-1 rounded text-ink-400 hover:bg-warm-50 hover:text-ink-600"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </aside>

        {/* 右侧：选中账号的笔记列表 */}
        <section className="col-span-12 md:col-span-8">
          {!selected ? (
            <div className="card">
              <div className="card-body py-20 text-center text-ink-400 text-sm">
                ← 选择左侧一个竞品账号查看抓到的笔记
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3 px-1">
                <div>
                  <div className="font-medium text-ink-700">@{selected.nickname} 的笔记</div>
                  <div className="text-xs text-ink-400 mt-0.5">
                    {selected.last_refreshed_at
                      ? `上次刷新：${new Date(selected.last_refreshed_at).toLocaleString()}`
                      : '尚未抓取，请先点「初次抓取」'}
                  </div>
                </div>
                <a href={selected.account_url} target="_blank" rel="noreferrer" className="text-xs text-coral-600 hover:underline">
                  原账号 →
                </a>
              </div>

              {notesLoading && <div className="text-sm text-ink-400 p-4">加载笔记…</div>}
              {!notesLoading && notes.length === 0 && (
                <div className="card">
                  <div className="card-body text-sm text-ink-400 text-center py-10">
                    没有抓到笔记，点左侧「初次抓取」开始
                  </div>
                </div>
              )}

              {/* v6.7 P2-1：批量沉淀工具条 */}
              {notes.length > 0 && (
                <div className="mb-4 flex items-center gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-morandi-50 to-warm-50 border border-morandi-200">
                  <div className="text-xl">🧬</div>
                  <div className="flex-1 text-sm">
                    <div className="font-medium text-ink-700">
                      勾选 3-20 条爆款笔记，AI 提炼出「我的专属爆款公式」+ 封面风格
                    </div>
                    <div className="text-xs text-ink-500 mt-0.5">
                      已选 <b>{selectedNoteIds.length}</b> 条 · 沉淀消耗 20 积分 · 沉淀后可在四模式中直接选用
                    </div>
                  </div>
                  <button
                    onClick={() => setShowDistillDialog(true)}
                    disabled={selectedNoteIds.length < 3}
                    className="btn-primary text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    📥 开始沉淀
                  </button>
                </div>
              )}

              {/* 运行中 / 最近的沉淀任务 */}
              {distillJobs.length > 0 && (
                <div className="mb-4 space-y-2">
                  {distillJobs.slice(0, 3).map(job => (
                    <DistillJobCard key={job.id} job={job} isActive={job.id === activeJobId} />
                  ))}
                </div>
              )}

              {imitatingNoteId && (
                <div className="mb-4">
                  <GenerationProgress
                    steps={NOTE_GENERATION_STEPS}
                    activeStepIndex={genProgress.activeStepIndex}
                    progressPercent={genProgress.progressPercent}
                    elapsedSec={genProgress.elapsedSec}
                    title="竞品仿写 · 创作进行中"
                    subtitle="学习竞品结构与角度，按你的人设重写"
                    error={error}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {notes.map(note => {
                  const isSelected = selectedNoteIds.includes(note.note_id)
                  return (
                  <div key={note.note_id}
                    className={`card overflow-hidden cursor-pointer transition ${
                      isSelected ? 'ring-2 ring-coral-400 shadow-deep' : 'hover:shadow-warmer'
                    }`}
                    onClick={() => toggleNoteSelected(note.note_id)}
                  >
                    <div className="aspect-[3/4] bg-warm-100 relative">
                      {note.cover_url && (
                        <img
                          src={note.cover_url}
                          alt=""
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                      )}
                      {note.isHot && (
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-coral-gradient text-white text-xs font-medium">
                          🔥 爆款
                        </div>
                      )}
                      {/* 复选框 */}
                      <div className={`absolute top-2 right-2 w-7 h-7 rounded-full grid place-items-center transition ${
                        isSelected ? 'bg-coral-600 text-white' : 'bg-white/80 text-ink-400'
                      }`}>
                        {isSelected ? '✓' : '+'}
                      </div>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="text-sm font-medium text-ink-700 line-clamp-2 min-h-[2.5rem]">
                        {note.title || '（无标题）'}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-ink-400">
                        <span>👍 {note.like_count}</span>
                        <span>⭐ {note.collect_count}</span>
                        <span>💬 {note.comment_count}</span>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); imitateNote(note) }}
                        disabled={!!imitatingNoteId}
                        className="btn-primary w-full text-sm py-2 disabled:opacity-50"
                      >
                        {imitatingNoteId === note.note_id ? '仿写中…' : '仿写成我的版本 →'}
                      </button>
                    </div>
                  </div>
                  )
                })}
              </div>
            </>
          )}
        </section>
      </div>
      )}

      {showAddDialog && (
        <AddDialog
          onClose={() => setShowAddDialog(false)}
          onSuccess={() => { setShowAddDialog(false); loadAccounts() }}
        />
      )}

      {showDistillDialog && selected && (
        <DistillConfirmDialog
          accountNickname={selected.nickname}
          noteCount={selectedNoteIds.length}
          onClose={() => setShowDistillDialog(false)}
          onConfirm={startDistill}
        />
      )}
    </div>
  )
}

function MyFormulasPanel({ formulas, loading, onRefresh, onDeleted }: {
  formulas: DistillFormula[]
  loading: boolean
  onRefresh: () => void
  onDeleted: () => void
}) {
  const navigate = useNavigate()

  const handleDelete = async (formulaId: string) => {
    if (!confirm('确认删除这条专属公式？')) return
    try {
      await api.delete(`/competitor/distill/formulas/${encodeURIComponent(formulaId)}`)
      onDeleted()
    } catch (e: any) {
      alert(e?.response?.data?.message || '删除失败')
    }
  }

  if (loading) {
    return <div className="text-center text-ink-400 py-16">加载公式库…</div>
  }

  if (formulas.length === 0) {
    return (
      <div className="card">
        <div className="card-body text-center py-16 space-y-3">
          <div className="text-5xl">🧬</div>
          <h3 className="font-bold text-ink-700">还没有专属公式</h3>
          <p className="text-sm text-ink-400 max-w-md mx-auto">
            在「竞品监控」里勾选 3～20 条爆款笔记做沉淀，AI 会提炼出带 🧬 前缀的私有公式，可在指引模式选用。
          </p>
          <button type="button" onClick={onRefresh} className="btn-secondary text-sm">刷新</button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-500">共 {formulas.length} 条沉淀公式 · 仅你可见 · 指引模式公式池带 🧬 前缀</p>
        <button type="button" onClick={onRefresh} className="btn-ghost text-sm">刷新</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {formulas.map(f => (
          <div key={f.formula_id} className="card">
            <div className="card-body space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-bold text-ink-700">🧬 {f.display_name}</div>
                  {f.industry_id && (
                    <div className="text-xs text-ink-400 mt-0.5">行业：{f.industry_id}</div>
                  )}
                </div>
                <span className="text-xs text-ink-400 shrink-0">已用 {f.use_count || 0} 次</span>
              </div>
              <p className="text-sm text-ink-500 line-clamp-3">{f.short_desc || '（无简介）'}</p>
              <div className="flex gap-2 pt-2 border-t border-warm-100">
                <button
                  type="button"
                  onClick={() => navigate('/app/create/guided')}
                  className="btn-primary text-sm flex-1"
                >
                  用此公式创作 →
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(f.formula_id)}
                  className="btn-ghost text-sm text-coral-600"
                >
                  删除
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// v6.7 P2-1：沉淀任务卡片
function DistillJobCard({ job, isActive }: { job: DistillJob; isActive: boolean }) {
  const statusLabel =
    job.status === 'pending' ? '排队中…' :
    job.status === 'running' ? `处理中（${job.progress}%）` :
    job.status === 'completed' ? '✅ 沉淀完成' :
    '❌ 沉淀失败'
  const statusClass =
    job.status === 'completed' ? 'bg-green-50 border-green-200 text-green-700' :
    job.status === 'failed' ? 'bg-red-50 border-red-200 text-red-700' :
    'bg-blue-50 border-blue-200 text-blue-700'

  return (
    <div className={`p-3 rounded-xl border ${statusClass} text-sm`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="font-medium">{statusLabel}{isActive ? ' · 监控中' : ''}</div>
          <div className="text-xs opacity-80 mt-0.5">
            {job.note_count} 条笔记 → 公式 <b>{job.formula_count || 0}</b> · 封面风格 <b>{job.cover_style_count || 0}</b>
            {job.progress_msg ? ` · ${job.progress_msg.slice(0, 60)}` : ''}
          </div>
          {job.error_message && (
            <div className="text-xs mt-1 text-red-700">{job.error_message}</div>
          )}
        </div>
      </div>
      {(job.status === 'pending' || job.status === 'running') && (
        <div className="mt-2 h-1.5 bg-white/60 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 transition-all" style={{ width: `${job.progress}%` }} />
        </div>
      )}
    </div>
  )
}

function DistillConfirmDialog({ accountNickname, noteCount, onClose, onConfirm }: {
  accountNickname: string; noteCount: number; onClose: () => void; onConfirm: () => void
}) {
  return (
    <div className="fixed inset-0 bg-ink-700/40 grid place-items-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-warmer w-full max-w-md p-6">
        <div className="text-2xl mb-2">🧬</div>
        <h3 className="text-lg font-bold text-ink-700 mb-1">沉淀「我的专属公式」</h3>
        <p className="text-sm text-ink-500 mb-4">
          AI 会拆解你选中的 <b className="text-ink-700">{noteCount}</b> 条「{accountNickname}」笔记，
          提炼 3-5 条专属爆款公式 + 2-3 种封面风格，存到你的私有资产库。
        </p>
        <div className="rounded-xl bg-warm-50 p-3 mb-4 text-xs text-ink-500 space-y-1.5">
          <div>💰 <b>消耗：20 积分</b>（一次沉淀 ≈ 1 次大模型大调用）</div>
          <div>⏱️ <b>耗时：约 30-60 秒</b>（异步任务，可关闭页面）</div>
          <div>🔐 <b>私密：仅你自己可见、可用</b>，不会公开给其他用户</div>
          <div>🧠 <b>沉淀后</b>：在「手动配置模式」公式池里会出现 🧬 前缀的专属公式</div>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="btn-secondary flex-1">取消</button>
          <button onClick={onConfirm} className="btn-primary flex-1">确认沉淀（20 积分）</button>
        </div>
      </div>
    </div>
  )
}

function AddDialog(props: { onClose: () => void; onSuccess: () => void }) {
  const globalIndustry = useWorkContextStore(s => s.industry)
  const [input, setInput] = useState('')
  const [industry, setIndustry] = useState(globalIndustry || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (globalIndustry) setIndustry(globalIndustry)
  }, [globalIndustry])

  const submit = async () => {
    if (!input.trim()) { setError('请输入小红书账号 URL 或 userId'); return }
    setError(''); setLoading(true)
    try {
      await api.post('/competitor', { input: input.trim(), industry: industry || null })
      props.onSuccess()
    } catch (e: any) {
      setError(e?.response?.data?.message || '添加失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center px-4 z-50">
      <div className="card w-full max-w-md">
        <div className="card-body space-y-4">
          <h3 className="font-bold text-ink-700 text-lg">添加竞品账号</h3>
          <div>
            <label className="label">小红书账号 URL 或 userId</label>
            <input
              className="input"
              placeholder="https://www.xiaohongshu.com/user/profile/xxxxxxxx"
              value={input}
              onChange={e => setInput(e.target.value)}
            />
            <div className="text-xs text-ink-400 mt-1">
              复制对方小红书主页地址粘贴进来，或者粘贴 userId（一长串字符）
            </div>
          </div>
          <div>
            <label className="label">行业分类（选填）</label>
            <select className="input" value={industry} onChange={e => setIndustry(e.target.value)}>
              <option value="">— 不分类 —</option>
              <option value="real_estate">房产置业</option>
              <option value="rental">出租运营</option>
              <option value="beauty">美业服饰</option>
              <option value="parenting">母婴亲子</option>
              <option value="food">餐饮美食</option>
              <option value="fitness">健身运动</option>
              <option value="education">教育培训</option>
              <option value="lifestyle">生活方式</option>
            </select>
          </div>
          {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={props.onClose} className="btn-secondary" disabled={loading}>取消</button>
            <button onClick={submit} className="btn-primary" disabled={loading}>
              {loading ? '解析中…' : '添加并开始抓取'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
