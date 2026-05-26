import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useUserStore } from '@/store/user'

export default function Login() {
  const navigate = useNavigate()
  const login = useUserStore(s => s.login)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(identifier.trim(), password)
      navigate('/app/dashboard')
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || '登录失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="card w-full max-w-md">
        <div className="card-body">
          <div className="text-center mb-8">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-coral-gradient grid place-items-center text-white text-2xl mb-3">飞</div>
            <h1 className="text-2xl font-bold text-ink-700">欢迎回来</h1>
            <p className="text-sm text-ink-400 mt-1">登录飞轮笔记，继续你的创作复利</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">邮箱或手机号</label>
              <input
                className="input"
                placeholder="example@email.com 或 138xxxxxx00"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">密码</label>
              <input
                type="password"
                className="input"
                placeholder="至少 6 位"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>}

            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? '登录中…' : '登 录'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-ink-500">
            还没账号？
            <Link to="/register" className="text-coral-600 hover:underline ml-1">立即注册</Link>
            <span className="mx-2 text-warm-300">|</span>
            <Link to="/" className="text-ink-400 hover:text-coral-600">回首页</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
