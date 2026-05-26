import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import api from '@/lib/api'
import { useUserStore } from '@/store/user'
import TierGateModal from '@/components/TierGateModal'
import { getCapabilities } from '@/lib/tierCapabilities'
import type { FlywheelStats, CalendarPlan } from '@/lib/types'

const PRODUCTION_MODES = [
  {
    id: 'express',
    emoji: '⚡',
    title: '极速模式',
    tagline: '一句话告诉 AI，1–3 分钟出稿',
    desc: '只输入一句主题，AI 自动配标题、写正文、想配图。最适合：临时蹭热点、突然想发但没思路。',
    badge: '最快',
    badgeClass: 'bg-coral-100 text-coral-700',
    link: '/app/create/express',
    accent: 'from-coral-50 to-warm-50',
    ringColor: 'group-hover:ring-coral-300',
    gate: null as null | 'guided' | 'scheduled' | 'competitor',
  },
  {
    id: 'batch',
    emoji: '📦',
    title: '批量生成',
    tagline: '多个主题一次排队，逐篇出完整笔记',
    desc: '粘贴或逐行添加主题，支持极速 / 指引两种模式，失败可单条重试。最适合：矩阵号、活动期连更。',
    badge: '最高效',
    badgeClass: 'bg-amber-100 text-amber-800',
    link: '/app/create/batch',
    accent: 'from-amber-50 to-warm-50',
    ringColor: 'group-hover:ring-amber-300',
    gate: null,
  },
  {
    id: 'guided',
    emoji: '🧬',
    title: '指引模式',
    tagline: '产品 + 画像 DNA，AI 顺着你的人设写',
    desc: '配好产品档案和客户画像，写出来的笔记会自带你的话术。最适合：稳定输出商业账号、品牌人设号。',
    badge: '最精准',
    badgeClass: 'bg-morandi-100 text-morandi-700',
    link: '/app/create/guided',
    accent: 'from-morandi-50 to-warm-50',
    ringColor: 'group-hover:ring-morandi-300',
    gate: 'guided' as const,
  },
  {
    id: 'calendar',
    emoji: '📅',
    title: '排期模式',
    tagline: '智能排期 + 一键生成（需专业版）',
    desc: 'AI 帮你按行业 + 节假日排好内容计划，到日期手动一键生成笔记。最适合：账号矩阵、长期稳定运营。',
    badge: '最省心',
    badgeClass: 'bg-blue-100 text-blue-700',
    link: '/app/calendar',
    accent: 'from-blue-50 to-warm-50',
    ringColor: 'group-hover:ring-blue-300',
    gate: 'scheduled' as const,
  },
  {
    id: 'competitor',
    emoji: '🎯',
    title: '竞品仿写',
    tagline: '盯住对手账号，把爆款改写成你的',
    desc: '添加竞品账号 URL，系统采集对方爆款笔记，一键仿写成你的人设版本。最适合：找不到选题、想抄爆款思路。',
    badge: '最聪明',
    badgeClass: 'bg-purple-100 text-purple-700',
    link: '/app/create/competitor',
    accent: 'from-purple-50 to-warm-50',
    ringColor: 'group-hover:ring-purple-300',
    gate: 'competitor' as const,
  },
]

export default function Dashboard() {
  const navigate = useNavigate()
  const user = useUserStore(s => s.user)
  const caps = getCapabilities(user)
  const [gateFeature, setGateFeature] = useState<'guided' | 'scheduled' | 'competitor' | 'publish' | 'by_ref' | null>(null)
  const [stats, setStats] = useState<FlywheelStats | null>(null)
  const [weekPlans, setWeekPlans] = useState<CalendarPlan[]>([])
  const [providerHealth, setProviderHealth] = useState<{ text: boolean; image: boolean } | null>(null)

  const weekStart = dayjs().startOf('week').add(1, 'day')
  const today = dayjs()

  useEffect(() => {
    api.get('/insights/flywheel').then(r => setStats(r.data.flywheel)).catch(() => {})
    api.get('/calendar', {
      params: {
        start: weekStart.format('YYYY-MM-DD'),
        end: weekStart.add(6, 'day').format('YYYY-MM-DD'),
      },
    }).then(r => setWeekPlans(r.data.plans || [])).catch(() => {})
    // v6.8：检查 provider 配置健康度（用户自配 + 平台 yaml 兜底）
    api.get('/provider-configs').then(r => {
      const data = r.data?.data || {}
      const platform = r.data?.platform || {}
      const resolved = r.data?.resolved
      setProviderHealth({
        text: resolved?.text ?? (!!data.text?.active || !!platform.text),
        image: resolved?.image ?? (!!data.image?.active || !!platform.image),
      })
    }).catch(() => setProviderHealth({ text: false, image: false }))
  }, [])

  const onboardingDone = !!user?.settings?.onboardingCompleted
  const hasAssets = !!stats && (stats.productCount > 0 || stats.personaCount > 0)

  const isModeLocked = (gate: typeof PRODUCTION_MODES[0]['gate']) => {
    if (!gate) return false
    if (gate === 'guided') return !caps.canGuided
    if (gate === 'scheduled') return !caps.canScheduledGenerate
    if (gate === 'competitor') return !caps.canCompetitor
    return false
  }

  const handleModeClick = (m: typeof PRODUCTION_MODES[0]) => {
    if (m.gate && isModeLocked(m.gate)) {
      setGateFeature(m.gate)
      return
    }
    navigate(m.link)
  }

  return (
    <div className="p-8 max-w-7xl">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-ink-700">{getGreeting()}，{user?.nickname || '创作者'}</h1>
        <p className="text-sm text-ink-400 mt-1">先在顶部设定「行业 · 产品 · 客户」，再选生产方式——全站自动继承，不用重复选</p>
      </header>

      {/* ── v6.7 P0-5：未配置文案引擎横幅（最高优先级，会阻塞核心生成）──────── */}
      {providerHealth && !providerHealth.text && (
        <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50/50 px-5 py-3 flex items-center gap-3 text-sm">
          <div className="text-lg">💡</div>
          <div className="flex-1 text-ink-600">未配置文案引擎时仍可使用平台试用配额；绑定自己的 Key 可更稳定、不限平台额度。</div>
          <Link to="/app/settings" className="text-blue-700 font-medium text-xs hover:underline">前往配置 →</Link>
        </div>
      )}
      {providerHealth && providerHealth.text && !providerHealth.image && (
        <div className="mb-6 rounded-2xl border border-blue-200 bg-blue-50/50 px-5 py-3 flex items-center gap-3 text-sm">
          <div className="text-lg">💡</div>
          <div className="flex-1 text-ink-600">未配置图像引擎时仍出文案，配图为占位；配置 Key 后可生成真实配图。</div>
          <Link to="/app/settings" className="text-blue-700 font-medium text-xs hover:underline">前往配置 →</Link>
        </div>
      )}

      {/* ── 引导横幅：仅当未填资料 + 未跳过 onboarding 时显示 ─────────────── */}
      {!onboardingDone && !hasAssets && (
        <div className="mb-6 rounded-2xl border border-coral-200 bg-gradient-to-r from-coral-50 to-warm-50 px-5 py-4 flex items-center gap-4">
          <div className="text-2xl">👋</div>
          <div className="flex-1">
            <div className="font-medium text-ink-700">用 1 分钟告诉 AI 你是谁，写出来更像人话</div>
            <div className="text-xs text-ink-500 mt-0.5">填一个产品 + 一个客户画像，往后 AI 写笔记都自动带你的卖点。也可以先试试极速模式。</div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Link to="/app/create/express" className="btn-primary text-sm whitespace-nowrap">先写一篇</Link>
            <Link to="/onboarding?quick=1" className="btn-secondary text-sm whitespace-nowrap">去填资料</Link>
          </div>
        </div>
      )}

      {/* ── 创作方式（首屏核心）──────────────────────────────────────── */}
      <section>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PRODUCTION_MODES.map(m => {
            const locked = m.gate ? isModeLocked(m.gate) : false
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeClick(m)}
                className={`group block w-full text-left rounded-2xl bg-gradient-to-br ${m.accent} p-6 border border-warm-100 shadow-sm hover:shadow-warm transition ring-2 ring-transparent ${m.ringColor} ${locked ? 'opacity-75' : ''}`}
              >
                <div className="flex items-start gap-4">
                  <div className="text-4xl leading-none">{m.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-bold text-ink-700 text-lg">{m.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${m.badgeClass}`}>{m.badge}</span>
                      {locked && <span className="text-xs px-2 py-0.5 rounded-full bg-warm-200 text-ink-600">需升级</span>}
                    </div>
                    <p className="text-sm text-ink-600 mb-2">{m.tagline}</p>
                    <p className="text-xs text-ink-400 leading-relaxed">{m.desc}</p>
                  </div>
                  <div className="text-coral-500 text-xl group-hover:translate-x-1 transition">→</div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <TierGateModal open={!!gateFeature} feature={gateFeature || 'guided'} onClose={() => setGateFeature(null)} />

      {/* ── 创作飞轮（次要信息，移到下半部分）──────────────────────────── */}
      <section className="card mt-8">
        <div className="card-body">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xl">🔁</span>
                <h2 className="text-lg font-bold text-ink-700">你的创作飞轮</h2>
              </div>
              <p className="text-sm text-ink-400">每完成一项，AI 就多一份"懂你"</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-coral-600">{stats?.dnaCompleteness ?? 0}%</div>
              <div className="text-xs text-ink-400">DNA 完成度</div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <FlywheelStep
              num={1}
              label="资产沉淀"
              count={`产品 ${stats?.productCount ?? 0} · 画像 ${stats?.personaCount ?? 0}`}
              link="/app/assets"
              done={!!stats && (stats.productCount > 0 || stats.personaCount > 0)}
            />
            <FlywheelStep
              num={2}
              label="智能生成"
              count={`已生成 ${(stats?.notes.draft ?? 0) + (stats?.notes.adopted ?? 0) + (stats?.notes.published ?? 0)} 篇`}
              link="/app/create"
              done={!!stats && (stats.notes.draft + stats.notes.adopted + stats.notes.published) > 0}
            />
            <FlywheelStep
              num={3}
              label="排期发布"
              count={`已发 ${stats?.publish.success ?? 0} 篇`}
              link="/app/publish"
              done={!!stats && stats.publish.success > 0}
            />
            <FlywheelStep
              num={4}
              label="采纳反哺"
              count="采纳越多，生成越贴你"
              link="/app/insights"
              done={!!stats && stats.publish.success > 3}
            />
          </div>
        </div>
      </section>

      {/* ── 本周排期（紧凑版，鼓励用日历模式）─────────────────────────── */}
      <section className="card mt-6">
        <div className="card-body">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-ink-700">本周排期</h3>
            <Link to="/app/calendar" className="text-sm text-coral-600 hover:underline">查看完整日历 →</Link>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 7 }).map((_, i) => {
              const date = weekStart.add(i, 'day')
              const dateStr = date.format('YYYY-MM-DD')
              const plan = weekPlans.find(p => p.date === dateStr)
              const isToday = date.isSame(today, 'day')
              return (
                <div key={i} className={`p-3 rounded-xl border ${
                  isToday ? 'border-coral-300 bg-coral-50' : 'border-warm-100 bg-warm-50/50'
                }`}>
                  <div className="text-xs text-ink-400 mb-1">{['周一','周二','周三','周四','周五','周六','周日'][i]}</div>
                  <div className={`text-lg font-bold ${isToday ? 'text-coral-600' : 'text-ink-700'}`}>{date.format('D')}</div>
                  <div className="mt-2 space-y-1">
                    {(plan?.items || []).slice(0, 2).map((it: any, idx: number) => (
                      <div key={idx} className="text-xs px-2 py-1 rounded bg-white border border-warm-100 text-ink-600 truncate" title={it.topic}>
                        {it.topic}
                      </div>
                    ))}
                    {!plan?.items?.length && (
                      <div className="text-xs text-ink-300">— —</div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {weekPlans.length === 0 && (
            <div className="mt-5 p-4 rounded-xl bg-morandi-50 text-sm text-morandi-700 flex items-center justify-between">
              <span>本周还没排期？让 AI 帮你一键排满 7 天</span>
              <Link to="/app/calendar?autoFill=1" className="btn-secondary text-sm">立即排满</Link>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function FlywheelStep(props: { num: number; label: string; count: string; link: string; done: boolean }) {
  return (
    <Link to={props.link} className={`block rounded-xl p-4 transition border-2 ${
      props.done ? 'border-coral-200 bg-coral-50/50' : 'border-warm-100 bg-warm-50/50'
    }`}>
      <div className="flex items-center gap-2 mb-1">
        <div className={`w-7 h-7 rounded-full grid place-items-center text-xs font-medium ${
          props.done ? 'bg-coral-gradient text-white' : 'bg-warm-200 text-ink-500'
        }`}>{props.done ? '✓' : props.num}</div>
        <div className="font-medium text-ink-700">{props.label}</div>
      </div>
      <div className="text-xs text-ink-400 ml-9">{props.count}</div>
    </Link>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 6) return '深夜好'
  if (h < 11) return '早上好'
  if (h < 13) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}
