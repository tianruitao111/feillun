import { Link } from 'react-router-dom'
import { useUserStore } from '@/store/user'
import { getCapabilities } from '@/lib/tierCapabilities'

export default function CreateHub() {
  const user = useUserStore(s => s.user)
  const caps = getCapabilities(user)

  return (
    <div className="p-8 max-w-5xl">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-ink-700">✨ 开始创作</h1>
        <p className="text-sm text-ink-400 mt-1">选择最适合此刻的创作方式</p>
      </header>

      <div className="grid grid-cols-2 gap-5">
        <ModeCard
          icon="⚡"
          title="极速模式"
          subtitle="1 分钟出稿"
          desc="一句话告诉 AI 你想写什么，立刻得到一篇完整笔记"
          link="/app/create/express"
          tag="所有套餐"
          cost="1 积分"
          unlocked={caps.canExpress}
        />
        <ModeCard
          icon="🧬"
          title="指引模式"
          subtitle="DNA 加持"
          desc="结合你的产品 + 画像 + 风格偏好，写出最像你的笔记"
          link="/app/create/guided"
          tag="基础版起"
          cost="2 积分"
          unlocked={caps.canGuided}
        />
        <ModeCard
          icon="📦"
          title="批量模式"
          subtitle="多篇连产"
          desc="一次添加多个主题，逐篇生成完整笔记，支持极速与指引"
          link="/app/create/batch"
          tag="所有套餐"
          cost="1-2 积分/篇"
          unlocked={caps.batch && caps.canExpress}
        />
        <ModeCard
          icon="🖼️"
          title="仿写模式"
          subtitle="同款封面"
          desc="上传一张你喜欢的封面，AI 学风格、保留你的内容"
          link="/app/create/by-ref"
          tag="专业版起"
          cost="3 积分"
          unlocked={caps.canByRef}
        />
        <ModeCard
          icon="📅"
          title="排期模式"
          subtitle="计划生产"
          desc="先去日历排满选题，专业版可一键生成"
          link="/app/calendar"
          tag="排期免费·生成需专业版"
          cost="2 积分/篇"
          unlocked={true}
        />
      </div>
    </div>
  )
}

function ModeCard(props: any) {
  const Card = (
    <div className={`card transition ${props.unlocked ? 'hover:shadow-warm hover:-translate-y-0.5' : 'opacity-60'}`}>
      <div className="card-body">
        <div className="flex items-start gap-4">
          <div className="text-4xl">{props.icon}</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-bold text-ink-700 text-lg">{props.title}</h3>
              <span className="tag-morandi">{props.subtitle}</span>
            </div>
            <p className="text-sm text-ink-500">{props.desc}</p>
            <div className="flex items-center gap-2 mt-3 text-xs text-ink-400">
              <span className="tag">{props.tag}</span>
              <span>•</span>
              <span>{props.cost}</span>
              {!props.unlocked && <span className="tag-coral ml-auto">升级解锁</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
  return props.unlocked ? <Link to={props.link}>{Card}</Link> : <div>{Card}</div>
}
