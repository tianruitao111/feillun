import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import dayjs from 'dayjs'
import api from '@/lib/api'
import type { FlywheelStats } from '@/lib/types'

export default function Insights() {
  const [stats, setStats] = useState<FlywheelStats | null>(null)
  const [topNotes, setTopNotes] = useState<any[]>([])
  const [trail, setTrail] = useState<any[]>([])
  const [weekly, setWeekly] = useState<any | null>(null)

  useEffect(() => {
    api.get('/insights/flywheel').then(r => setStats(r.data.flywheel))
    api.get('/insights/top-notes').then(r => setTopNotes(r.data.notes || []))
    api.get('/insights/dna-evolution').then(r => setTrail(r.data.trail || []))
    api.get('/insights/weekly-summary').then(r => setWeekly(r.data.summary))
  }, [])

  return (
    <div className="p-8 max-w-7xl">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-ink-700">📊 数据中心</h1>
        <p className="text-sm text-ink-400 mt-1">采纳与发布数据驱动创作优化 —— 非小红书站外互动数据</p>
      </header>

      {/* 飞轮汇总 */}
      <section className="grid grid-cols-4 gap-4 mb-8">
        <StatCard label="DNA 完成度" value={`${stats?.dnaCompleteness ?? 0}%`} highlight />
        <StatCard label="累计生成" value={`${(stats?.notes.draft ?? 0) + (stats?.notes.adopted ?? 0) + (stats?.notes.published ?? 0)} 篇`} />
        <StatCard label="已采纳" value={`${stats?.notes.adopted ?? 0} 篇`} />
        <StatCard label="已发布" value={`${stats?.publish.success ?? 0} 篇`} />
      </section>

      {/* 本周报告 */}
      {weekly && (
        <section className="card mb-6">
          <div className="card-body">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xl">📅</span>
              <h2 className="font-bold text-ink-700">最近 7 天</h2>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-coral-50">
                <div className="text-3xl font-bold text-coral-700">{weekly.generated_7d}</div>
                <div className="text-xs text-coral-600 mt-1">生成笔记数</div>
              </div>
              <div className="p-4 rounded-xl bg-morandi-50">
                <div className="text-3xl font-bold text-morandi-700">{weekly.published_7d}</div>
                <div className="text-xs text-morandi-600 mt-1">发布执行次数</div>
              </div>
              <div className="p-4 rounded-xl bg-warm-100">
                <div className="text-3xl font-bold text-ink-700">{weekly.guided_7d}</div>
                <div className="text-xs text-ink-600 mt-1">指引模式（DNA 加持）</div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* 爆款笔记 */}
        <section className="col-span-2 card">
          <div className="card-body">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-ink-700">⭐ 飞轮精选</h2>
                <p className="text-xs text-ink-400 mt-1">按采纳状态与完成度排序（非小红书互动量）</p>
              </div>
            </div>

            {topNotes.length === 0 ? (
              <div className="py-12 text-center text-ink-400">
                <div className="text-5xl mb-2">📝</div>
                <div className="text-sm mb-3">还没有采纳过的笔记</div>
                <Link to="/app/create" className="btn-primary text-sm">去创作</Link>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {topNotes.map((n: any) => (
                  <Link
                    key={n.id}
                    to={`/app/create/result/${n.id}`}
                    className="block rounded-xl border border-warm-100 hover:border-coral-300 transition overflow-hidden"
                  >
                    {n.cover_url ? (
                      <img src={n.cover_url} alt="" className="w-full aspect-square object-cover" />
                    ) : (
                      <div className="w-full aspect-square bg-warm-50 grid place-items-center text-3xl">📝</div>
                    )}
                    <div className="p-3">
                      <div className="text-xs font-medium text-ink-700 line-clamp-2">{n.title}</div>
                      <div className="text-xs text-ink-400 mt-1">{n.generation_mode}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* DNA 进化轨迹 */}
        <section className="card">
          <div className="card-body">
            <h2 className="font-bold text-ink-700 mb-1">🧬 DNA 进化轨迹</h2>
            <p className="text-xs text-ink-400 mb-4">每一次更新，飞轮都在升级</p>

            {trail.length === 0 ? (
              <div className="text-sm text-ink-400 py-4 text-center">还没有更新记录</div>
            ) : (
              <ol className="relative border-l border-warm-200 ml-3 space-y-4">
                {trail.slice(0, 15).map((t: any, i: number) => (
                  <li key={i} className="ml-4">
                    <div className="absolute -left-1.5 w-3 h-3 rounded-full bg-coral-gradient" />
                    <div className="text-xs text-ink-400">{dayjs(t.at).format('MM-DD HH:mm')}</div>
                    <div className="text-sm text-ink-700 mt-0.5">
                      {t.source === 'asset' ? '更新资产：' : '生成笔记：'}
                      <span className="font-medium">{t.name}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function StatCard({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`card ${highlight ? 'ring-2 ring-coral-300' : ''}`}>
      <div className="card-body">
        <div className={`text-3xl font-bold ${highlight ? 'text-coral-600' : 'text-ink-700'}`}>{value}</div>
        <div className="text-xs text-ink-400 mt-1">{label}</div>
      </div>
    </div>
  )
}
