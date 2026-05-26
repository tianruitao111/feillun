import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useUserStore } from '@/store/user'
import { useWorkContextStore } from '@/store/workContext'
import WorkContextBar from '@/components/WorkContextBar'
import { useEffect } from 'react'

const navItems = [
  { to: '/app/dashboard', label: '工作台', icon: '🏠' },
  { to: '/app/assets', label: '资产中心', icon: '🧬' },
  { to: '/app/create', label: '开始创作', icon: '✨' },
  { to: '/app/create/competitor', label: '竞品监控', icon: '🎯' },
  { to: '/app/calendar', label: '内容日历', icon: '📅' },
  { to: '/app/publish', label: '发布中心', icon: '🚀' },
  { to: '/app/insights', label: '数据中心', icon: '📊' },
  { to: '/app/industry-insight', label: '行业洞察', icon: '🔭' },
  { to: '/app/settings', label: '系统设置', icon: '⚙️' },
  { to: '/app/subscribe', label: '套餐与积分', icon: '💎' },
]

export default function Layout() {
  const navigate = useNavigate()
  const user = useUserStore(s => s.user)
  const loadMe = useUserStore(s => s.loadMe)
  const logout = useUserStore(s => s.logout)
  const hydrateWorkContext = useWorkContextStore(s => s.hydrate)

  useEffect(() => {
    if (!user) {
      loadMe().then(u => { if (!u) navigate('/login') })
    }
  }, [])

  // 登录后加载全局工作上下文（行业 + 产品 + 画像）
  useEffect(() => {
    if (user) hydrateWorkContext()
  }, [user?.id])

  const tierLabel: Record<string, string> = {
    free: '免费版', basic: '基础版', pro: '专业版', flagship: '旗舰版',
  }

  return (
    <div className="min-h-screen flex bg-soft-warm">
      <aside className="w-60 bg-white border-r border-warm-100 px-4 py-6 flex flex-col">
        <div className="flex items-center gap-2 px-2 mb-8">
          <div className="w-9 h-9 rounded-xl bg-coral-gradient grid place-items-center text-white text-lg">飞</div>
          <div>
            <div className="font-bold text-ink-700">飞轮笔记</div>
            <div className="text-xs text-ink-400">让创作长出复利</div>
          </div>
        </div>

        <nav className="flex flex-col gap-1 flex-1">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-coral-50 text-coral-700'
                    : 'text-ink-500 hover:bg-warm-50 hover:text-ink-700'
                }`
              }
            >
              <span>{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {user && (
          <div className="mt-auto pt-4 border-t border-warm-100">
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="w-9 h-9 rounded-full bg-morandi-gradient grid place-items-center text-white font-medium">
                {user.nickname?.slice(0, 1) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-ink-700 truncate">{user.nickname}</div>
                <div className="text-xs text-ink-400">
                  {tierLabel[user.subscriptionTier]} · {user.currentCredits} 积分
                </div>
              </div>
            </div>
            <button
              onClick={() => { logout(); navigate('/login') }}
              className="w-full mt-2 px-3 py-2 rounded-xl text-sm text-ink-500 hover:bg-warm-50 hover:text-ink-700 transition text-left"
            >
              退出登录
            </button>
          </div>
        )}
      </aside>

      <main className="flex-1 overflow-x-hidden">
        {/* v6.7 P0-4：套餐过期提醒条 */}
        {user?.subscriptionExpired && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-sm text-amber-800 flex items-center justify-between">
            <span>⚠️ 您的 <b>{tierLabel[user.originalTier || user.subscriptionTier]}</b> 套餐已到期，当前以 <b>免费版</b> 权益运行。续费可恢复全部权益。</span>
            <button
              onClick={() => navigate('/app/subscribe')}
              className="px-3 py-1 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700"
            >立即续费</button>
          </div>
        )}
        <WorkContextBar />
        <Outlet />
      </main>
    </div>
  )
}
