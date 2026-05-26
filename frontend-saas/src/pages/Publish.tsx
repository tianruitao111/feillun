import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { useUserStore } from '@/store/user'
import { getCapabilities } from '@/lib/tierCapabilities'
import type { SaasXhsAccount, SaasPublishTask, WorkerStatus } from '@/lib/types'

type Tab = 'pending' | 'success' | 'failed' | 'accounts'

export default function Publish() {
  const [tab, setTab] = useState<Tab>('pending')
  const [workerStatus, setWorkerStatus] = useState<WorkerStatus | null>(null)
  const user = useUserStore(s => s.user)
  const caps = getCapabilities(user)

  useEffect(() => {
    const refresh = () => api.get('/publish/worker-status').then(r => setWorkerStatus(r.data.status))
    refresh()
    const t = setInterval(refresh, 10000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="p-8 max-w-7xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-ink-700">🚀 发布中心</h1>
        <p className="text-sm text-ink-400 mt-1">通过你本地的飞轮笔记客户端 + AdsPower 实现自动化发布</p>
      </header>

      {!caps.canPublish && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-4 text-sm text-amber-900">
          免费版不含发布账号绑定。你仍可在<strong>笔记结果页复制发布包</strong>手动发布。
          <a href="/app/subscribe" className="ml-2 text-coral-700 font-medium hover:underline">查看套餐 →</a>
        </div>
      )}

      {/* 客户端状态条 */}
      <div className={`mb-6 px-5 py-4 rounded-2xl border ${
        workerStatus?.online ? 'bg-morandi-50 border-morandi-200' : 'bg-coral-50 border-coral-200'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full ${workerStatus?.online ? 'bg-morandi-500 animate-pulse' : 'bg-coral-500'}`} />
            <div>
              <div className="font-medium text-ink-700">
                {workerStatus?.online ? '飞轮笔记客户端已连接' : '飞轮笔记客户端未连接'}
              </div>
              <div className="text-xs text-ink-500 mt-0.5">
                {workerStatus?.online ? (
                  <>
                    AdsPower：{workerStatus.adsPowerOk ? '✓ 正常' : '✗ 异常'} ·
                    指纹环境：{workerStatus.fingerprintOk ? '✓ 正常' : '✗ 异常'} ·
                    版本 v{workerStatus.workerVersion}
                  </>
                ) : '请下载并打开飞轮笔记客户端，并登录你的账号'}
              </div>
            </div>
          </div>
          {!workerStatus?.online && (
            <button
              onClick={() => api.get('/desktop/latest').then(r => window.open(r.data.release.mac.url))}
              className="btn-primary text-sm"
            >下载客户端</button>
          )}
        </div>
      </div>

      <div className="flex gap-2 mb-5 p-1 bg-warm-100 rounded-xl w-fit">
        <TabBtn label="待发布" active={tab === 'pending'} onClick={() => setTab('pending')} />
        <TabBtn label="已发布" active={tab === 'success'} onClick={() => setTab('success')} />
        <TabBtn label="失败" active={tab === 'failed'} onClick={() => setTab('failed')} />
        <TabBtn label="我的账号" active={tab === 'accounts'} onClick={() => setTab('accounts')} />
      </div>

      {tab === 'accounts' ? <AccountList /> : <TaskList status={tab === 'pending' ? '' : tab} />}

      <div className="mt-8 p-5 rounded-2xl bg-warm-50 border border-warm-200">
        <h3 className="font-bold text-ink-700 mb-2 flex items-center gap-2">
          <span>⚠️</span> 自动化发布免责声明
        </h3>
        <Disclaimer />
      </div>
    </div>
  )
}

function TabBtn({ label, active, onClick }: any) {
  return (
    <button onClick={onClick} className={`px-5 py-2 rounded-lg text-sm font-medium transition ${
      active ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'
    }`}>{label}</button>
  )
}

function TaskList({ status }: { status: string }) {
  const [tasks, setTasks] = useState<SaasPublishTask[]>([])
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    const params: any = { limit: 100 }
    if (status === 'success') params.status = 'success'
    if (status === 'failed') params.status = 'failed'
    api.get('/publish/tasks', { params }).then(r => {
      let list = r.data.tasks || []
      if (!status) list = list.filter((t: any) => ['pending', 'dispatching'].includes(t.status))
      setTasks(list)
      setLoading(false)
    })
  }

  useEffect(load, [status])

  const handleCancel = async (id: number) => {
    await api.post(`/publish/tasks/${id}/cancel`)
    load()
  }

  if (loading) return <div className="text-center text-ink-400 py-8">加载中…</div>
  if (tasks.length === 0) return (
    <div className="text-center py-12 text-ink-400">
      <div className="text-5xl mb-2">📤</div>
      <div>暂无任务</div>
    </div>
  )

  return (
    <div className="space-y-3">
      {tasks.map(t => (
        <div key={t.id} className="card">
          <div className="card-body flex items-center gap-4">
            {Array.isArray(t.image_urls) && t.image_urls[0] && (
              <img src={t.image_urls[0]} alt="" className="w-16 h-16 rounded-lg object-cover" />
            )}
            <div className="flex-1 min-w-0">
              <div className="font-medium text-ink-700 truncate">{t.title}</div>
              <div className="text-xs text-ink-400 mt-1">
                账号：{t.account_name} · 创建：{new Date(t.created_at).toLocaleString()}
              </div>
              {t.error_message && <div className="text-xs text-coral-600 mt-1">错误：{t.error_message}</div>}
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className={`tag ${
                t.status === 'success' ? 'tag-morandi' :
                t.status === 'failed' ? 'tag-coral' :
                t.status === 'cancelled' ? 'tag' : 'tag-coral'
              }`}>
                {statusLabel(t.status)}
              </span>
              {t.note_url && <a href={t.note_url} target="_blank" className="text-xs text-coral-600 hover:underline">查看笔记 ↗</a>}
              {(t.status === 'pending' || t.status === 'dispatching') && (
                <button onClick={() => handleCancel(t.id)} className="text-xs text-ink-400 hover:text-coral-600">取消</button>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function statusLabel(s: string) {
  return ({ pending: '待执行', dispatching: '执行中', success: '已发布', failed: '失败', cancelled: '已取消' } as any)[s] || s
}

function AccountList() {
  const [accounts, setAccounts] = useState<SaasXhsAccount[]>([])
  const [showNew, setShowNew] = useState(false)
  const [workerToken, setWorkerToken] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')
  const [syncError, setSyncError] = useState('')
  const [workerOnline, setWorkerOnline] = useState(false)

  const load = () => api.get('/publish/accounts').then(r => setAccounts(r.data.accounts || []))

  useEffect(() => {
    load()
    api.get('/desktop/worker-token').then(r => setWorkerToken(r.data.workerToken || '')).catch(() => {})
    api.get('/publish/worker-status').then(r => setWorkerOnline(!!r.data.status?.online)).catch(() => {})
  }, [])

  const copyToken = async () => {
    if (!workerToken) return
    try {
      await navigator.clipboard.writeText(workerToken)
      setSyncMsg('Token 已复制')
      setTimeout(() => setSyncMsg(''), 2000)
    } catch {
      setSyncError('复制失败，请手动选中复制')
    }
  }

  const handleSync = async () => {
    setSyncError('')
    setSyncMsg('')
    setSyncing(true)
    try {
      const { data } = await api.post('/publish/accounts/sync-via-worker')
      if (data.success) {
        setSyncMsg(data.message || '同步成功')
        load()
      } else {
        setSyncError(data.message || '同步失败')
      }
    } catch (err: any) {
      setSyncError(err?.response?.data?.message || '同步失败，请确保发布助手已连接')
    } finally {
      setSyncing(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确认解绑此账号？')) return
    await api.delete(`/publish/accounts/${id}`)
    load()
  }

  return (
    <div>
      <div className="mb-5 p-4 rounded-2xl border border-blue-200 bg-blue-50/60">
        <div className="font-semibold text-ink-700 mb-1">Web 模式 — 发布助手同步说明</div>
        <p className="text-sm text-ink-600 mb-3">
          账号同步依赖飞轮笔记客户端（发布助手）。请确保客户端已启动，并使用以下 Token 连接到云服务器。
        </p>
        {workerToken ? (
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <code className="text-xs bg-white border border-warm-200 rounded-lg px-3 py-2 font-mono break-all flex-1 min-w-[200px]">
              {workerToken}
            </code>
            <button type="button" onClick={copyToken} className="btn-secondary text-xs">复制 Token</button>
          </div>
        ) : (
          <p className="text-xs text-ink-400 mb-3">加载 Token 中…</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing || !workerOnline}
            className="btn-primary text-sm disabled:opacity-50"
          >
            {syncing ? '同步中…' : '从发布助手同步账号'}
          </button>
          {!workerOnline && (
            <span className="text-xs text-coral-600">发布助手未连接，请先打开客户端</span>
          )}
          {syncMsg && <span className="text-xs text-emerald-600">{syncMsg}</span>}
        </div>
        {syncError && (
          <pre className="text-xs text-coral-700 bg-coral-50 border border-coral-200 rounded-lg px-3 py-2 mt-3 whitespace-pre-wrap">
            {syncError}
          </pre>
        )}
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-ink-500">共 <span className="font-medium text-ink-700">{accounts.length}</span> 个绑定账号</div>
        <div className="flex gap-2">
          <button onClick={handleSync} disabled={syncing} className="btn-secondary text-sm">同步账号</button>
          <button onClick={() => setShowNew(true)} className="btn-primary">＋ 手动绑定</button>
        </div>
      </div>

      {accounts.length === 0 ? (
        <div className="card">
          <div className="card-body text-center py-12">
            <div className="text-5xl mb-3">📱</div>
            <h3 className="font-bold text-ink-700 mb-1">还没绑定小红书账号</h3>
            <p className="text-sm text-ink-400 mb-4">在 AdsPower 里创建好环境后，填它的 Profile ID 即可</p>
            <button onClick={() => setShowNew(true)} className="btn-primary">立即绑定</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {accounts.map(a => (
            <div key={a.id} className="card">
              <div className="card-body flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-coral-100 grid place-items-center text-coral-700 font-bold">{a.nickname?.[0] || '?'}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-ink-700 truncate">{a.nickname}</div>
                  <div className="text-xs text-ink-400 mt-0.5">AdsPower {a.ads_env_id}</div>
                </div>
                <button onClick={() => handleDelete(a.id)} className="btn-ghost text-xs text-coral-600">解绑</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showNew && <BindAccountDialog onClose={() => { setShowNew(false); load() }} />}
    </div>
  )
}

function BindAccountDialog({ onClose }: { onClose: () => void }) {
  const [nickname, setNickname] = useState('')
  const [adsEnvId, setAdsEnvId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    setError('')
    if (!nickname.trim() || !adsEnvId.trim()) { setError('请填写完整信息'); return }
    setSubmitting(true)
    try {
      await api.post('/publish/accounts', { nickname: nickname.trim(), adsEnvId: adsEnvId.trim() })
      onClose()
    } catch (err: any) {
      setError(err?.response?.data?.message || '绑定失败')
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center p-4">
      <div className="card w-full max-w-md">
        <div className="card-body">
          <h2 className="text-xl font-bold text-ink-700 mb-1">绑定小红书账号</h2>
          <p className="text-sm text-ink-400 mb-5">通过 AdsPower 指纹环境管理账号，账号信息只存在你本地</p>
          <div className="space-y-4">
            <div>
              <label className="label">账号备注</label>
              <input className="input" placeholder="例：北京海淀刘姐 / 主号" value={nickname} onChange={e => setNickname(e.target.value)} />
            </div>
            <div>
              <label className="label">AdsPower Profile ID</label>
              <input className="input" placeholder="例：kxx1abc23" value={adsEnvId} onChange={e => setAdsEnvId(e.target.value)} />
              <p className="text-xs text-ink-400 mt-1">在 AdsPower 客户端 → 浏览器配置 → 复制 ID</p>
            </div>
          </div>
          {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg mt-3">{error}</div>}
          <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-warm-100">
            <button onClick={onClose} className="btn-secondary">取消</button>
            <button onClick={submit} disabled={submitting} className="btn-primary">{submitting ? '提交中…' : '保存'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Disclaimer() {
  const [text, setText] = useState('')
  useEffect(() => {
    fetch('/api/saas/publish/disclaimer').then(r => r.text()).then(setText)
  }, [])
  return <pre className="text-xs text-ink-500 whitespace-pre-wrap leading-relaxed">{text}</pre>
}
