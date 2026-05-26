import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '@/lib/api'
import { copyPublishPack } from '@/lib/copyPublishPack'
import NoteResultCard from '@/components/NoteResultCard'
import type { SaasNote, SaasXhsAccount } from '@/lib/types'

export default function CreateResult() {
  const { noteId } = useParams()
  const navigate = useNavigate()
  const [note, setNote] = useState<SaasNote | null>(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState<Partial<SaasNote>>({})
  const [adopted, setAdopted] = useState(false)
  const [showPublish, setShowPublish] = useState(false)

  useEffect(() => {
    if (!noteId) return
    api.get(`/generate/notes/${noteId}`).then(r => {
      setNote(r.data.note)
      setEditForm({
        title: r.data.note.title,
        content: r.data.note.content,
        topics: r.data.note.topics,
      })
    })
  }, [noteId])

  const handleAdopt = async () => {
    if (!note) return
    await api.put(`/generate/notes/${note.id}/adopt`)
    setAdopted(true)
  }

  const handleSaveEdit = async () => {
    if (!note) return
    const { data } = await api.put(`/generate/notes/${note.id}/edit`, editForm)
    setNote(data.note)
    setEditing(false)
  }

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    alert(`${label} 已复制到剪贴板`)
  }

  if (!note) return <div className="p-12 text-center text-ink-400">加载中…</div>

  return (
    <div className="p-8 max-w-6xl">
      <header className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-ink-700 truncate">📝 {note.title}</h1>
            <div className="flex items-center gap-2 mt-2 text-sm text-ink-500 flex-wrap">
              <span className="tag-morandi">{modeLabel(note.generationMode)}</span>
              <span>{note.pages?.length || 0} 页</span>
              <span>·</span>
              <span>{new Date(note.createdAt).toLocaleString()}</span>
              {note.status === 'adopted' && <span className="tag-coral">已采纳</span>}
              {note.status === 'published' && <span className="tag-coral">已发布</span>}
            </div>
          </div>
          <button onClick={() => navigate(-1)} className="btn-ghost shrink-0">← 返回</button>
        </div>

        {note.generationMeta && (note.generationMeta.formula || note.generationMeta.subTheme || note.generationMeta.coverStyle) && (
          <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-coral-50 to-warm-50 border border-coral-100">
            <div className="text-xs text-ink-500 mb-2">🧠 AI 用了这些技巧</div>
            <div className="flex flex-wrap gap-2">
              {note.generationMeta.formula?.displayName && (
                <span className="px-3 py-1 rounded-lg bg-white/80 border text-sm text-coral-700">
                  📐 {note.generationMeta.formula.displayName}
                </span>
              )}
              {note.generationMeta.coverStyle?.displayName && (
                <span className="px-3 py-1 rounded-lg bg-white/80 border text-sm text-blue-700">
                  🎨 {note.generationMeta.coverStyle.displayName}
                </span>
              )}
            </div>
          </div>
        )}
      </header>

      <div className="grid lg:grid-cols-[minmax(300px,380px)_1fr] gap-6 items-start">
        {/* 左侧：编辑与操作 */}
        <div className="space-y-4">
          <div className="card">
            <div className="card-body space-y-4">
              <h3 className="font-bold text-ink-700">编辑文案</h3>
              {editing ? (
                <>
                  <div>
                    <label className="label">标题</label>
                    <input className="input" value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">正文</label>
                    <textarea className="textarea min-h-[200px]" value={editForm.content || ''} onChange={e => setEditForm({ ...editForm, content: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">话题</label>
                    <input className="input" value={editForm.topics || ''} onChange={e => setEditForm({ ...editForm, topics: e.target.value })} />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setEditing(false)} className="btn-secondary flex-1">取消</button>
                    <button onClick={handleSaveEdit} className="btn-primary flex-1">保存</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-ink-500">右侧为完整预览；左侧可改标题正文，或采纳、发布。</p>
                  <button onClick={() => setEditing(true)} className="btn-ghost w-full">✏️ 编辑文案</button>
                  <button
                    onClick={() => copyText(`${note.title}\n\n${note.content}\n\n${note.topics}`, '完整内容')}
                    className="btn-secondary w-full"
                  >
                    📋 一键复制
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <h3 className="font-bold text-ink-700 mb-3">发布到小红书</h3>
              <p className="text-xs text-ink-500 mb-3">推荐：复制发布包，手动粘贴到小红书 App。进阶用户可用发布助手自动发布。</p>
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyPublishPack(note)
                  alert(ok ? '发布包已复制（标题+正文+话题+配图链接）' : '复制失败，请手动选择复制')
                }}
                className="btn-primary w-full mb-2"
              >
                📋 复制发布包
              </button>
              <button onClick={() => setShowPublish(true)} className="btn-secondary w-full">🚀 自动发布（需客户端）</button>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <h3 className="font-bold text-ink-700 mb-3">这一篇用得上吗？</h3>
              <button
                onClick={handleAdopt}
                disabled={adopted || note.status === 'adopted'}
                className={`btn-primary w-full ${adopted ? '!bg-morandi-500' : ''}`}
              >
                {adopted || note.status === 'adopted' ? '✓ 已采纳' : '👍 采纳，记入飞轮'}
              </button>
              <p className="text-[11px] text-ink-400 mt-2">采纳后，后续生成会参考你近期采纳的笔记风格</p>
            </div>
          </div>

          <div className="card">
            <div className="card-body">
              <h3 className="font-bold text-ink-700 mb-3">不满意？</h3>
              <div className="space-y-2">
                <Link to="/app/create/express" className="block px-3 py-2 rounded-lg text-sm hover:bg-warm-50 text-ink-600">
                  ↻ 重新生成（同样主题）
                </Link>
                <Link to="/app/create/guided" className="block px-3 py-2 rounded-lg text-sm hover:bg-warm-50 text-ink-600">
                  🧬 用 DNA 重写
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：笔记卡片预览 + 单张重生成 */}
        <NoteResultCard
          note={note}
          onNoteChange={setNote}
          headerTitle="笔记预览"
          headerHint="标题、正文与分页配图 · 每张图可单独重新生成"
        />
      </div>

      {showPublish && <PublishDialog note={note} onClose={() => setShowPublish(false)} />}
    </div>
  )
}

function modeLabel(mode: string) {
  const m: Record<string, string> = {
    express: '极速模式',
    guided: '指引模式',
    scheduled: '排期模式',
    by_ref: '仿写模式',
    by_competitor: '竞品仿写',
  }
  return m[mode] || mode
}

function PublishDialog({ note, onClose }: { note: SaasNote; onClose: () => void }) {
  const navigate = useNavigate()
  const [accounts, setAccounts] = useState<SaasXhsAccount[]>([])
  const [accountId, setAccountId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/publish/accounts').then(r => {
      setAccounts(r.data.accounts || [])
      if (r.data.accounts?.[0]) setAccountId(r.data.accounts[0].id)
    })
  }, [])

  const submit = async () => {
    if (!accountId) { setError('请选择一个账号'); return }
    setSubmitting(true)
    try {
      await api.post('/publish/tasks', { noteId: note.id, accountId })
      navigate('/app/publish')
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } }
      setError(e?.response?.data?.message || '发布失败')
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center p-4">
      <div className="card w-full max-w-md">
        <div className="card-body">
          <h2 className="text-xl font-bold text-ink-700 mb-1">发布到小红书</h2>
          <p className="text-sm text-ink-400 mb-5">通过本地飞轮笔记客户端 + AdsPower 自动发布</p>

          {accounts.length === 0 ? (
            <div className="p-4 rounded-xl bg-warm-50 text-center">
              <p className="text-sm text-ink-500 mb-3">尚未绑定小红书账号</p>
              <Link to="/app/publish" className="btn-primary text-sm">去绑定 →</Link>
            </div>
          ) : (
            <div className="space-y-2">
              {accounts.map(a => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAccountId(a.id)}
                  className={`w-full px-4 py-3 rounded-xl border text-left transition ${
                    accountId === a.id ? 'border-coral-400 bg-coral-50' : 'border-warm-200'
                  }`}
                >
                  <div className="font-medium text-ink-700">{a.nickname}</div>
                </button>
              ))}
            </div>
          )}

          {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg mt-3">{error}</div>}

          <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-warm-100">
            <button type="button" onClick={onClose} className="btn-secondary">取消</button>
            <button type="button" onClick={submit} disabled={submitting || !accountId || accounts.length === 0} className="btn-primary">
              {submitting ? '提交中…' : '立即发布'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
