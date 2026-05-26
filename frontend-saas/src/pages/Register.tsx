import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useUserStore } from '@/store/user'

export default function Register() {
  const navigate = useNavigate()
  const register = useUserStore(s => s.register)
  const [mode, setMode] = useState<'email' | 'phone'>('email')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!agreed) { setError('请先勾选同意协议'); return }
    setError('')
    setLoading(true)
    try {
      await register({
        email: mode === 'email' ? email.trim() : undefined,
        phone: mode === 'phone' ? phone.trim() : undefined,
        password,
        nickname: nickname.trim() || undefined,
      })
      navigate('/onboarding?quick=1')
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || '注册失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid place-items-center px-4 py-12">
      <div className="card w-full max-w-md">
        <div className="card-body">
          <div className="text-center mb-6">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-coral-gradient grid place-items-center text-white text-2xl mb-3">飞</div>
            <h1 className="text-2xl font-bold text-ink-700">免费开通飞轮笔记</h1>
            <p className="text-sm text-ink-400 mt-1">3 积分体验极速创作（标题+正文+配图）；指引/发布/竞品需升级套餐</p>
          </div>

          <div className="flex gap-2 mb-5 p-1 bg-warm-100 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('email')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${mode === 'email' ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'}`}
            >
              邮箱注册
            </button>
            <button
              type="button"
              onClick={() => setMode('phone')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${mode === 'phone' ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'}`}
            >
              手机号注册
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'email' ? (
              <div>
                <label className="label">邮箱</label>
                <input type="email" className="input" placeholder="example@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
            ) : (
              <div>
                <label className="label">手机号</label>
                <input className="input" placeholder="138xxxxxx00" value={phone} onChange={e => setPhone(e.target.value)} required />
              </div>
            )}
            <div>
              <label className="label">密码</label>
              <input type="password" className="input" placeholder="至少 6 位，建议含字母数字" value={password} onChange={e => setPassword(e.target.value)} minLength={6} required />
            </div>
            <div>
              <label className="label">昵称（选填）</label>
              <input className="input" placeholder="例：北京海淀刘姐" value={nickname} onChange={e => setNickname(e.target.value)} />
            </div>

            <label className="flex items-start gap-2 text-xs text-ink-500 cursor-pointer">
              <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-0.5" />
              <span>
                我已阅读并同意
                <a href="/terms" target="_blank" className="text-coral-600 mx-0.5">《用户协议》</a>
                与
                <a href="/privacy" target="_blank" className="text-coral-600 mx-0.5">《隐私政策》</a>
                ，理解并同意自动化发布的
                <a href="/disclaimer" target="_blank" className="text-coral-600 mx-0.5">《免责声明》</a>
              </span>
            </label>

            {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? '注册中…' : '免费开通'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-ink-500">
            已有账号？
            <Link to="/login" className="text-coral-600 hover:underline ml-1">直接登录</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
