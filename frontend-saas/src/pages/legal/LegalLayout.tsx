import { Link, NavLink } from 'react-router-dom'
import { type ReactNode } from 'react'

export default function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-soft-warm">
      <header className="bg-white border-b border-warm-100">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-coral-gradient grid place-items-center text-white">飞</div>
            <span className="font-bold text-ink-700">飞轮笔记</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <LegalNavLink to="/terms">用户协议</LegalNavLink>
            <LegalNavLink to="/privacy">隐私政策</LegalNavLink>
            <LegalNavLink to="/refund">退款政策</LegalNavLink>
            <LegalNavLink to="/disclaimer">AI 免责声明</LegalNavLink>
            <Link to="/" className="text-ink-400 hover:text-coral-600">回首页</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        <h1 className="text-3xl font-bold text-ink-700 mb-6">{title}</h1>
        <article className="prose-legal">
          {children}
        </article>
      </main>

      <footer className="text-center text-xs text-ink-400 pb-10">
        © 2026 飞轮笔记 · 京 ICP 备 XXXXXXXX 号
      </footer>
    </div>
  )
}

function LegalNavLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink to={to} className={({ isActive }) => isActive ? 'text-coral-600 font-medium' : 'text-ink-500 hover:text-coral-600'}>
      {children}
    </NavLink>
  )
}
