import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import api from '@/lib/api'

interface TierMeta {
  key: string
  label: string
  monthlyCredits: number
  productLimit: number
  personaLimit: number
  accountLimit: number
  modes: string[]
  priceCents: number
}

const INDUSTRY_BLOCKS = [
  { emoji: '🏠', name: '房产置业', stat: '场景：学区房/婚房/置换 · DNA 字段 12 项' },
  { emoji: '🔑', name: '出租运营', stat: '场景：托管/长租/酒店式公寓 · 真实案例库' },
  { emoji: '💄', name: '美业服饰', stat: '场景：美容/美甲/穿搭 · 风格偏好沉淀' },
  { emoji: '👶', name: '母婴亲子', stat: '场景：孕产/早教/用品测评 · 月龄分层' },
  { emoji: '🍜', name: '餐饮美食', stat: '场景：探店/食谱/食材推荐 · 味型库' },
  { emoji: '💪', name: '健身运动', stat: '场景：健身房/居家/营养餐 · 体型分型' },
  { emoji: '📚', name: '教育培训', stat: '场景：K12/考研/兴趣 · 知识图谱' },
  { emoji: '✨', name: '生活方式', stat: '场景：家居/收纳/习惯 · 美学风格库' },
]

export default function Home() {
  const [tiers, setTiers] = useState<TierMeta[]>([])

  useEffect(() => {
    api.get('/auth/tiers').then(r => setTiers(r.data.tiers || [])).catch(() => {})
  }, [])

  return (
    <div className="min-h-screen">
      {/* 顶栏 */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-warm-100">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-coral-gradient grid place-items-center text-white">飞</div>
            <span className="font-bold text-ink-700">飞轮笔记</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm text-ink-600">
            <a href="#flywheel" className="hover:text-coral-600">飞轮叙事</a>
            <a href="#industries" className="hover:text-coral-600">行业深度</a>
            <a href="#cases" className="hover:text-coral-600">真实案例</a>
            <a href="#pricing" className="hover:text-coral-600">价格方案</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-ink-600 hover:text-coral-600">登录</Link>
            <Link to="/register" className="btn-primary text-sm">免费试用</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="px-6 py-20">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-coral-50 text-coral-700 text-sm font-medium mb-6">
            🚀 8 大行业 · 资产沉淀 + 四种创作模式
          </div>
          <h1 className="text-5xl md:text-6xl font-bold text-ink-700 mb-6 leading-tight">
            让 AI 学会
            <span className="bg-coral-gradient bg-clip-text text-transparent">你的生意</span>
            <br />
            写出最像你的笔记
          </h1>
          <p className="text-xl text-ink-500 max-w-3xl mx-auto mb-10 leading-relaxed">
            把你的产品、客户、风格偏好沉淀成 AI 可复用的<span className="text-coral-600 font-medium">三层 DNA</span>，
            每发一篇笔记，AI 都更懂你的生意一点。<br />
            <span className="text-base">不再每次重新解释自己 · 一个人也能日更 3 平台</span>
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Link to="/register" className="btn-primary text-base px-8 py-3.5">立即免费试用 · 3 积分体验</Link>
            <a href="#flywheel" className="btn-secondary text-base px-8 py-3.5">看「飞轮」怎么转</a>
          </div>
          <div className="mt-10 text-sm text-ink-400">
            内测开放中 · 注册即送 3 积分体验极速模式
          </div>
        </div>
      </section>

      {/* 飞轮 */}
      <section id="flywheel" className="px-6 py-20 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-ink-700 mb-3">为什么我们叫"飞轮"？</h2>
            <p className="text-lg text-ink-500">市面 AI 工具是单次工具，我们是会"长大"的合作伙伴</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <FlywheelStage num="1" title="资产沉淀" icon="🧬" desc="产品、客户、风格一次配置，AI 永久记住" />
            <FlywheelStage num="2" title="智能生成" icon="✨" desc="极速 / 批量 / 指引 / 仿写 / 排期，按需选用" />
            <FlywheelStage num="3" title="排期发布" icon="🚀" desc="本地客户端 + AdsPower 自动发布，账号在你手里" />
            <FlywheelStage num="4" title="数据反哺" icon="🔁" desc="采纳偏好被记录，下一次 AI 更懂你的爆款" />
          </div>

          <div className="mt-10 p-6 rounded-2xl bg-coral-50 border border-coral-200 text-center">
            <div className="font-bold text-coral-700 mb-1">真正的复利</div>
            <p className="text-sm text-coral-600">
              用得越久 → DNA 越完整 → 笔记越像你 → 数据越好 → AI 学到的偏好越精准。
            </p>
          </div>
        </div>
      </section>

      {/* 三层 DNA */}
      <section className="px-6 py-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-ink-700 mb-3">三层 DNA 构成"懂你"</h2>
            <p className="text-lg text-ink-500">通用 AI 工具只会"写得对"，飞轮笔记让 AI"写得像你"</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <DnaCard
              num="01"
              title="产品 DNA"
              subtitle="你卖什么"
              points={['核心卖点', '典型场景', '真实案例', '价格区间', '视觉调性']}
            />
            <DnaCard
              num="02"
              title="客户 DNA"
              subtitle="你打动谁"
              points={['人群标签', '核心痛点', '触发场景', '决策路径', '常见拒绝']}
            />
            <DnaCard
              num="03"
              title="风格 DNA"
              subtitle="你长什么样"
              points={['语气偏好', '封面风格', '行业禁忌', '采纳记录', 'AI 已学到']}
            />
          </div>
        </div>
      </section>

      {/* 行业 */}
      <section id="industries" className="px-6 py-20 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-ink-700 mb-3">深耕 8 大行业的"真垂直"</h2>
            <p className="text-lg text-ink-500">不是"写小红书"，而是"会写你这一行的小红书"</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {INDUSTRY_BLOCKS.map(it => (
              <div key={it.name} className="card hover:shadow-warm transition">
                <div className="card-body">
                  <div className="text-3xl mb-3">{it.emoji}</div>
                  <div className="font-bold text-ink-700 mb-2">{it.name}</div>
                  <div className="text-xs text-ink-400">{it.stat}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 案例 */}
      <section id="cases" className="px-6 py-20">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-ink-700 mb-3">真实场景，可被验证</h2>
            <p className="text-lg text-ink-500">不是漂亮 demo，是商家真实的使用故事</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <CaseCard
              tag="海淀房产经纪"
              title="一个人日更 3 个账号"
              quote={'以前一个学区房专题要憋一下午，现在飞轮记住了我的"5 分钟通勤逻辑"，10 分钟出 3 篇。'}
              result="月均接待提升 2.4 倍"
            />
            <CaseCard
              tag="母婴博主"
              title="2 个月涨粉 1.2 万"
              quote="把女儿的月龄发育线传给 AI 后，每篇笔记都像我说的话，再也不用熬夜改。"
              result="爆款率 28% / 笔均互动 380+"
            />
            <CaseCard
              tag="美甲工作室主理人"
              title="3 个店员一起发"
              quote={'工作室 3 个店员各管一个号，AI 已经能区分"她们仨"的语气了，惊呆。'}
              result="月预约从 80 → 230"
            />
          </div>
        </div>
      </section>

      {/* 价格 */}
      <section id="pricing" className="px-6 py-20 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-ink-700 mb-3">免费试用，按需升级</h2>
            <p className="text-lg text-ink-500">3 积分体验 · 支付功能内测中</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {(tiers.length > 0 ? tiers : DEFAULT_TIERS).map(t => (
              <PricingCard key={t.key} tier={t} />
            ))}
          </div>
          <p className="text-center text-sm text-ink-400 mt-8">
            年付 8 折 / 季付 9 折 · 在线支付即将开放，内测用户请联系客服开通
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 bg-coral-gradient text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold mb-4">现在就让你的飞轮开始转动</h2>
          <p className="text-lg opacity-90 mb-8">注册送 3 积分 · 5 分钟完成首次配置</p>
          <Link to="/register" className="inline-block bg-white text-coral-600 px-10 py-4 rounded-2xl font-bold hover:bg-coral-50 transition">
            立即免费试用
          </Link>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="px-6 py-10 bg-ink-900 text-warm-200">
        <div className="max-w-6xl mx-auto grid md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 font-bold text-white mb-3">
              <div className="w-7 h-7 rounded-lg bg-coral-gradient grid place-items-center text-white">飞</div>
              飞轮笔记
            </div>
            <p className="text-xs text-warm-300">让创作长出复利</p>
          </div>
          <div>
            <div className="font-medium text-white mb-3">产品</div>
            <ul className="space-y-1 text-xs">
              <li><a href="#flywheel" className="hover:text-coral-300">飞轮叙事</a></li>
              <li><a href="#industries" className="hover:text-coral-300">行业深度</a></li>
              <li><a href="#pricing" className="hover:text-coral-300">套餐价格</a></li>
            </ul>
          </div>
          <div>
            <div className="font-medium text-white mb-3">合规</div>
            <ul className="space-y-1 text-xs">
              <li><a href="/terms" className="hover:text-coral-300">用户协议</a></li>
              <li><a href="/privacy" className="hover:text-coral-300">隐私政策</a></li>
              <li><a href="/disclaimer" className="hover:text-coral-300">AI 内容免责声明</a></li>
              <li><a href="/refund" className="hover:text-coral-300">退款政策</a></li>
            </ul>
          </div>
          <div>
            <div className="font-medium text-white mb-3">联系</div>
            <ul className="space-y-1 text-xs">
              <li>客服微信：feilun_help</li>
              <li>邮箱：support@feilunbiji.com</li>
              <li>工作时间：10:00 - 22:00</li>
            </ul>
          </div>
        </div>
        <div className="max-w-6xl mx-auto mt-8 pt-6 border-t border-ink-700 text-xs text-warm-400 flex justify-between">
          <div>© 2026 飞轮笔记 · 京 ICP 备 XXXXXXXX 号</div>
          <div>本平台不为发布结果做承诺，用户应遵守平台规则与法律法规</div>
        </div>
      </footer>
    </div>
  )
}

function FlywheelStage(props: any) {
  return (
    <div className="card hover:shadow-warm transition">
      <div className="card-body text-center">
        <div className="text-3xl mb-2">{props.icon}</div>
        <div className="text-xs text-coral-500 font-medium mb-1">阶段 {props.num}</div>
        <div className="font-bold text-ink-700 mb-2">{props.title}</div>
        <p className="text-xs text-ink-500">{props.desc}</p>
      </div>
    </div>
  )
}

function DnaCard(props: any) {
  return (
    <div className="card border-t-4 border-t-coral-400">
      <div className="card-body">
        <div className="text-coral-600 text-sm font-medium mb-1">{props.num}</div>
        <div className="text-2xl font-bold text-ink-700 mb-1">{props.title}</div>
        <div className="text-sm text-ink-400 mb-4">— {props.subtitle}</div>
        <ul className="space-y-2 text-sm text-ink-600">
          {props.points.map((p: string) => (
            <li key={p} className="flex items-center gap-2">
              <span className="text-coral-500">✓</span>
              {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function CaseCard(props: any) {
  return (
    <div className="card">
      <div className="card-body">
        <span className="tag-coral mb-3">{props.tag}</span>
        <h3 className="font-bold text-ink-700 text-lg mb-3">{props.title}</h3>
        <p className="text-sm text-ink-600 leading-relaxed mb-4">"{props.quote}"</p>
        <div className="text-sm text-morandi-700 font-medium border-t border-warm-100 pt-3">{props.result}</div>
      </div>
    </div>
  )
}

function PricingCard({ tier }: { tier: TierMeta }) {
  const priceYuan = (tier.priceCents / 100).toFixed(0)
  const TIER_NAMES: any = { free: '免费版', basic: '基础版', pro: '专业版', flagship: '旗舰版' }
  const isPro = tier.key === 'pro'

  return (
    <div className={`card ${isPro ? 'ring-2 ring-coral-400 relative' : ''}`}>
      {isPro && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-coral-gradient text-white text-xs font-medium">
          🔥 推荐
        </div>
      )}
      <div className="card-body">
        <div className="text-center pb-4 border-b border-warm-100">
          <div className="font-bold text-ink-700 text-lg mb-1">{TIER_NAMES[tier.key] || tier.label}</div>
          <div className="flex items-baseline justify-center gap-1">
            {tier.priceCents === 0 ? (
              <span className="text-3xl font-bold text-ink-700">免费</span>
            ) : (
              <>
                <span className="text-3xl font-bold text-coral-600">¥{priceYuan}</span>
                <span className="text-sm text-ink-400">/ 月</span>
              </>
            )}
          </div>
        </div>
        <ul className="text-sm text-ink-600 space-y-2 my-5">
          <li>· 每月 <strong>{tier.monthlyCredits}</strong> 积分</li>
          <li>· {tier.productLimit} 个产品档案</li>
          <li>· {tier.personaLimit} 个客户画像</li>
          <li>· {tier.accountLimit} 个发布账号</li>
          <li>· {tier.modes.length} 种生成模式</li>
        </ul>
        <Link
          to="/register"
          className={isPro ? 'btn-primary w-full' : 'btn-secondary w-full'}
        >
          {tier.priceCents === 0 ? '免费开通' : '立即升级'}
        </Link>
      </div>
    </div>
  )
}

const DEFAULT_TIERS: TierMeta[] = [
  { key: 'free', label: '免费版', monthlyCredits: 3, productLimit: 1, personaLimit: 1, accountLimit: 0, modes: ['express'], priceCents: 0 },
  { key: 'basic', label: '基础版', monthlyCredits: 30, productLimit: 1, personaLimit: 1, accountLimit: 1, modes: ['express', 'guided'], priceCents: 9900 },
  { key: 'pro', label: '专业版', monthlyCredits: 100, productLimit: 5, personaLimit: 5, accountLimit: 1, modes: ['express', 'guided', 'scheduled', 'by_ref'], priceCents: 29900 },
  { key: 'flagship', label: '旗舰版', monthlyCredits: 500, productLimit: 999, personaLimit: 999, accountLimit: 5, modes: ['express', 'guided', 'scheduled', 'by_ref'], priceCents: 99900 },
]
