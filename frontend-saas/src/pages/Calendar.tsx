import { useEffect, useState, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import dayjs from 'dayjs'
import api from '@/lib/api'
import { extractApiError } from '@/lib/extractApiError'
import { industryLabel } from '@/lib/constants'
import { useWorkContextStore } from '@/store/workContext'
import { useUserStore } from '@/store/user'
import { getCapabilities } from '@/lib/tierCapabilities'
import TierGateModal from '@/components/TierGateModal'
import TopicBankPanel from '@/components/TopicBankPanel'
import CalendarDayStudio from '@/components/CalendarDayStudio'
import type { CalendarPlan, CalendarPlanItem } from '@/lib/types'

type PageTab = 'calendar' | 'topicbank'

export default function Calendar() {
  const [params] = useSearchParams()
  const user = useUserStore(s => s.user)
  const caps = getCapabilities(user)
  const [plans, setPlans] = useState<CalendarPlan[]>([])
  const [selectedDate, setSelectedDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [showAutoFill, setShowAutoFill] = useState(params.get('autoFill') === '1')
  const [tab, setTab] = useState<PageTab>('calendar')
  const [monthOffset, setMonthOffset] = useState(0)
  const [showStudio, setShowStudio] = useState(false)
  const [studioIndices, setStudioIndices] = useState<number[] | null>(null)
  const [showBatchGate, setShowBatchGate] = useState(false)

  const viewMonth = useMemo(() => dayjs().add(monthOffset, 'month'), [monthOffset])
  const monthStart = viewMonth.startOf('month')
  const monthEnd = viewMonth.endOf('month')

  const load = () => {
    api.get('/calendar', {
      params: {
        start: monthStart.format('YYYY-MM-DD'),
        end: monthEnd.format('YYYY-MM-DD'),
      },
    }).then(r => setPlans(r.data.plans || []))
  }
  useEffect(load, [monthOffset])

  const days: dayjs.Dayjs[] = []
  const firstDayOfWeek = (monthStart.day() + 6) % 7 // 周一是 0
  for (let i = 0; i < firstDayOfWeek; i++) days.push(monthStart.subtract(firstDayOfWeek - i, 'day'))
  for (let i = 0; i < monthEnd.date(); i++) days.push(monthStart.add(i, 'day'))
  while (days.length % 7 !== 0) days.push(days[days.length - 1].add(1, 'day'))

  const planFor = (date: string) => plans.find(p => p.date.startsWith(date))
  const selectedPlan = planFor(selectedDate)

  const openStudio = (indices: number[] | null) => {
    setStudioIndices(indices)
    setShowStudio(true)
  }

  const dayStats = useMemo(() => {
    const items = selectedPlan?.items || []
    const pending = items.filter(it => !it.status || it.status === 'planned').length
    const generated = items.filter(it => it.status === 'generated').length
    const published = items.filter(it => it.status === 'published').length
    return { total: items.length, pending, generated, published }
  }, [selectedPlan])

  return (
    <div className="p-8 max-w-7xl">
      <header className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-700">📅 内容日历</h1>
          <p className="text-sm text-ink-400 mt-1">所有套餐可排期；<strong>立即生成</strong>需专业版（到日期手动一键生成，非自动）</p>
        </div>
        {tab === 'calendar' && (
          <button onClick={() => setShowAutoFill(true)} className="btn-primary">⚡ 一键排满</button>
        )}
      </header>

      {!caps.canScheduledGenerate && tab === 'calendar' && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm text-amber-900">
          当前套餐可<strong>排期与选题</strong>，「立即生成」需升级到专业版。
          <Link to="/app/subscribe" className="ml-2 text-coral-700 font-medium hover:underline">查看套餐 →</Link>
        </div>
      )}

      <div className="flex gap-2 mb-6 p-1 bg-warm-100 rounded-xl w-fit">
        <button onClick={() => setTab('calendar')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition ${tab === 'calendar' ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'}`}>
          📅 月历排期
        </button>
        <button onClick={() => setTab('topicbank')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition ${tab === 'topicbank' ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'}`}>
          📚 选题库
        </button>
      </div>

      {tab === 'topicbank' ? (
        <TopicBankPanel selectedDate={selectedDate} onAddedToCalendar={() => { setTab('calendar'); load() }} />
      ) : (
      <div className="grid grid-cols-3 gap-6">
        {/* 左：日历表格 */}
        <div className="col-span-2 card">
          <div className="card-body">
            <div className="flex items-center justify-between mb-4">
              <button type="button" onClick={() => setMonthOffset(m => m - 1)} className="btn-ghost text-sm px-2">←</button>
              <div className="font-bold text-ink-700">{monthStart.format('YYYY 年 M 月')}</div>
              <button type="button" onClick={() => setMonthOffset(m => m + 1)} className="btn-ghost text-sm px-2">→</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-xs text-ink-400 mb-2 text-center">
              {['周一','周二','周三','周四','周五','周六','周日'].map(d => <div key={d}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {days.map((d, i) => {
                const dStr = d.format('YYYY-MM-DD')
                const inMonth = d.month() === monthStart.month()
                const plan = planFor(dStr)
                const isToday = d.isSame(dayjs(), 'day')
                const isSelected = dStr === selectedDate
                return (
                  <button
                    key={i}
                    onClick={() => setSelectedDate(dStr)}
                    className={`relative aspect-square p-2 rounded-lg text-left transition ${
                      !inMonth ? 'opacity-30' : ''
                    } ${
                      isSelected ? 'bg-coral-100 ring-2 ring-coral-400' :
                      isToday ? 'bg-coral-50' :
                      plan ? 'bg-morandi-50 hover:bg-morandi-100' : 'hover:bg-warm-50'
                    }`}
                  >
                    <div className={`text-sm font-medium ${isToday ? 'text-coral-700' : 'text-ink-700'}`}>{d.format('D')}</div>
                    {plan && plan.items.length > 0 && (
                      <div className="absolute bottom-1 left-2 right-2 flex gap-0.5">
                        {plan.items.slice(0, 3).map((_, j) => (
                          <div key={j} className="flex-1 h-1 rounded-full bg-morandi-400" />
                        ))}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* 右：当日详情 */}
        <div className="card">
          <div className="card-body">
            <div className="font-bold text-ink-700 mb-1">{dayjs(selectedDate).format('M 月 D 日')} 排期</div>
            {selectedPlan?.items?.[0]?.weekdayLabel && (
              <div className="text-xs text-coral-700 bg-coral-50 border border-coral-100 rounded-lg px-2 py-1 mb-3 inline-block">
                📋 {selectedPlan.items[0].weekdayLabel}
              </div>
            )}
            {!selectedPlan || selectedPlan.items.length === 0 ? (
              <div className="py-8 text-center">
                <div className="text-4xl mb-2">📆</div>
                <p className="text-sm text-ink-400 mb-3">这一天还没排</p>
                <button onClick={() => setShowAutoFill(true)} className="btn-secondary text-sm">一键排满</button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                  <div className="rounded-lg bg-warm-50 border border-warm-100 py-2">
                    <div className="text-lg font-bold text-ink-700 tabular-nums">{dayStats.total}</div>
                    <div className="text-[11px] text-ink-400">计划</div>
                  </div>
                  <div className="rounded-lg bg-morandi-50 border border-morandi-100 py-2">
                    <div className="text-lg font-bold text-morandi-700 tabular-nums">{dayStats.generated + dayStats.published}</div>
                    <div className="text-[11px] text-ink-400">已生成</div>
                  </div>
                  <div className="rounded-lg bg-coral-50 border border-coral-100 py-2">
                    <div className="text-lg font-bold text-coral-700 tabular-nums">{dayStats.pending}</div>
                    <div className="text-[11px] text-ink-400">待生成</div>
                  </div>
                </div>

                {dayStats.pending > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!caps.canScheduledGenerate) {
                        setShowBatchGate(true)
                        return
                      }
                      openStudio(null)
                    }}
                    className={`btn-primary w-full mb-3 text-sm justify-center ${!caps.canScheduledGenerate ? 'opacity-70' : ''}`}
                  >
                    {caps.canScheduledGenerate
                      ? `⚡ 开始生成全部（${dayStats.pending} 篇）`
                      : '⚡ 开始生成（需专业版）'}
                  </button>
                )}

                <DayPlanGroupedList
                  items={selectedPlan.items}
                  canGenerate={caps.canScheduledGenerate}
                  onGenerateOne={idx => openStudio([idx])}
                />
                <TierGateModal open={showBatchGate} feature="scheduled" onClose={() => setShowBatchGate(false)} />
              </>
            )}
          </div>
        </div>
      </div>
      )}

      {showAutoFill && <AutoFillDialog onClose={() => { setShowAutoFill(false); load() }} startDate={selectedDate} />}

      {showStudio && selectedPlan && selectedPlan.items.length > 0 && (
        <CalendarDayStudio
          planDate={selectedDate}
          items={selectedPlan.items}
          planIndices={studioIndices}
          onClose={() => setShowStudio(false)}
          onRefresh={load}
        />
      )}
    </div>
  )
}

type AutoFillMode = 'industry' | 'ai' | 'template' | 'mixed'

interface IndustryWeekDay {
  weekday: string
  label: string
  slots: { subThemeId: string; subThemeLabel: string; count: number; emoji?: string }[]
  totalCount: number
}

interface IndustrySystemTemplate {
  source: string
  days: IndustryWeekDay[]
}

interface WeeklyTemplate {
  id: string; name: string; description: string; bestFor: string[]; recommended: boolean
  days: { day: number; subTheme: string; hint?: string }[]
}

interface CompetitorNoteOption {
  note_id: string; title: string; account_nickname: string
}

const WEEKDAY_CN: Record<string, string> = {
  monday: '周一', tuesday: '周二', wednesday: '周三', thursday: '周四',
  friday: '周五', saturday: '周六', sunday: '周日',
}

function AutoFillDialog({ onClose, startDate }: { onClose: () => void; startDate: string }) {
  const { industry, productAssetId, personaAssetId, productName, personaName } = useWorkContextStore()
  const [mode, setMode] = useState<AutoFillMode>('industry')
  const [days, setDays] = useState(7)
  const [topicsPerDay, setTopicsPerDay] = useState(1)

  const [industryTemplate, setIndustryTemplate] = useState<IndustrySystemTemplate | null>(null)
  const [industryTemplateLoading, setIndustryTemplateLoading] = useState(false)

  // 模板模式
  const [templates, setTemplates] = useState<WeeklyTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [templateId, setTemplateId] = useState('')

  // 竞品混合模式
  const [compNotes, setCompNotes] = useState<CompetitorNoteOption[]>([])
  const [compLoading, setCompLoading] = useState(false)
  const [pickedCompNoteIds, setPickedCompNoteIds] = useState<string[]>([])

  // v6.7 P1-1：智能模式（AI 模式下的二级开关）
  const [useCompetitorTrends, setUseCompetitorTrends] = useState(false)
  const [rhythmModel, setRhythmModel] = useState<'balanced' | 'aggressive_growth' | 'brand_trust'>('balanced')
  const [preferTopicBank, setPreferTopicBank] = useState(true)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // 行业周度模板（与内部 WEEKLY_TEMPLATES 同源）
  useEffect(() => {
    if (mode !== 'industry' || !industry) {
      setIndustryTemplate(null)
      return
    }
    setIndustryTemplateLoading(true)
    api.get(`/weekly-templates?industry=${industry}`)
      .then(r => setIndustryTemplate(r.data.industrySystemTemplate || null))
      .catch(() => setIndustryTemplate(null))
      .finally(() => setIndustryTemplateLoading(false))
  }, [mode, industry])

  // 切到营销预设模板模式时加载 preset kits
  useEffect(() => {
    if (mode !== 'template' || templates.length > 0) return
    setTemplatesLoading(true)
    api.get('/weekly-templates' + (industry ? `?industry=${industry}` : ''))
      .then(r => {
        const list = r.data.templates || []
        list.sort((a: any, b: any) => Number(b.recommended) - Number(a.recommended))
        setTemplates(list)
      })
      .catch(err => setError('周模板加载失败：' + (err?.response?.data?.message || err.message)))
      .finally(() => setTemplatesLoading(false))
  }, [mode, industry, templates.length])

  // 切到竞品混合模式时加载用户的竞品笔记
  useEffect(() => {
    if (mode !== 'mixed' || compNotes.length > 0) return
    setCompLoading(true)
    api.get('/competitor/notes-pool?limit=30')
      .then(r => setCompNotes(r.data.notes || []))
      .catch(() => setCompNotes([])) // 没竞品账号也允许，前端只是空列表
      .finally(() => setCompLoading(false))
  }, [mode])

  const submit = async () => {
    setError('')
    setSubmitting(true)
    try {
      if (!industry && (mode === 'industry' || mode === 'template')) {
        setError('请先在页面顶部设定行业')
        setSubmitting(false)
        return
      }
      const body: any = {
        startDate,
        days,
        topicsPerDay,
        productAssetId,
        personaAssetId,
        mode,
        industry,
        // v6.7 P1-1：智能模式参数
        useCompetitorTrends: (mode === 'ai' && useCompetitorTrends) || mode === 'mixed',
        rhythmModel,
        preferTopicBank,
      }
      if (mode === 'template') {
        if (!templateId) { setError('请选择一个周模板'); setSubmitting(false); return }
        body.templateId = templateId
      }
      if (mode === 'mixed') {
        body.competitorNoteIds = pickedCompNoteIds
      }
      await api.post('/calendar/auto-fill', body)
      onClose()
    } catch (err: any) {
      setError(err?.response?.data?.message || '排期失败')
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center p-4">
      <div className="card w-full max-w-2xl max-h-[90vh] overflow-auto">
        <div className="card-body">
          <h2 className="text-xl font-bold text-ink-700 mb-1">⚡ 一键排满</h2>
          <p className="text-sm text-ink-400 mb-4">默认按<strong>行业周度模板</strong>（如「痛点唤醒日」+ 子主题槽位）排期，与内部版同一套逻辑</p>

          {/* Mode 切换 */}
          <div className="grid grid-cols-2 gap-2 mb-5 p-1 bg-warm-100 rounded-xl">
            <button onClick={() => setMode('industry')}
              className={`px-3 py-2 rounded-lg text-sm transition ${mode === 'industry' ? 'bg-white shadow-deep text-ink-700 font-medium' : 'text-ink-500'}`}>
              📋 行业周模板
            </button>
            <button onClick={() => setMode('ai')}
              className={`px-3 py-2 rounded-lg text-sm transition ${mode === 'ai' ? 'bg-white shadow-deep text-ink-700 font-medium' : 'text-ink-500'}`}>
              🤖 AI 自由生成
            </button>
            <button onClick={() => setMode('template')}
              className={`px-3 py-2 rounded-lg text-sm transition ${mode === 'template' ? 'bg-white shadow-deep text-ink-700 font-medium' : 'text-ink-500'}`}>
              📦 营销预设包
            </button>
            <button onClick={() => setMode('mixed')}
              className={`px-3 py-2 rounded-lg text-sm transition ${mode === 'mixed' ? 'bg-white shadow-deep text-ink-700 font-medium' : 'text-ink-500'}`}>
              🎯 AI + 竞品仿写
            </button>
          </div>

          <div className="space-y-4">
            {/* 通用：日期 + 篇数 */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">从哪天开始？</label>
                <input type="date" className="input" defaultValue={startDate} readOnly />
              </div>
              <div>
                <label className="label">每天几篇？</label>
                <div className="flex gap-1 flex-wrap">
                  {[1, 3, 5, 10, 20, 30].map(n => (
                    <button key={n} onClick={() => setTopicsPerDay(n)}
                      className={`flex-1 min-w-[3rem] py-2 rounded-lg border text-sm transition ${topicsPerDay === n ? 'border-coral-400 bg-coral-50 text-coral-700' : 'border-warm-200'}`}>
                      {n} 篇
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="label">排几天？</label>
              <div className="flex gap-2">
                {[3, 7, 14, 30].map(n => (
                  <button key={n} onClick={() => setDays(n)}
                    className={`flex-1 py-2 rounded-lg border text-sm transition ${days === n ? 'border-coral-400 bg-coral-50 text-coral-700' : 'border-warm-200'}`}>
                    {n} 天
                  </button>
                ))}
              </div>
            </div>

            {/* 行业周模板模式 */}
            {mode === 'industry' && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-warm-50 border border-warm-100 text-sm text-ink-700 space-y-1">
                  <div>行业：{industryLabel(industry)}</div>
                  <div>产品：{productName || '未选'} · 客户：{personaName || '未选'}</div>
                </div>
                <div className="text-xs text-ink-500">
                  按<strong>真实星期几</strong>匹配模板（周一可能是「痛点唤醒日」），子主题按 slot 权重缩放到每天 {topicsPerDay} 篇；选题库优先，不足时 AI 生成 topic + keyPoints 简报。
                </div>
                {industryTemplateLoading ? (
                  <div className="text-sm text-ink-400 py-4 text-center">加载行业周模板…</div>
                ) : industryTemplate?.days?.length ? (
                  <div className="rounded-xl border border-warm-200 overflow-hidden max-h-48 overflow-y-auto">
                    {industryTemplate.days.map(d => (
                      <div key={d.weekday} className="px-3 py-2 border-b border-warm-100 last:border-0 text-xs">
                        <div className="font-medium text-ink-700">{WEEKDAY_CN[d.weekday] || d.weekday} · {d.label}</div>
                        <div className="text-ink-400 mt-0.5 line-clamp-1">
                          {d.slots.slice(0, 4).map(s => `${s.emoji || ''}${s.subThemeLabel}×${s.count}`).join(' · ')}
                          {d.slots.length > 4 ? ' …' : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : industry ? (
                  <div className="text-xs text-ink-400">暂无专属模板，将使用通用 7 天节奏</div>
                ) : null}
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={preferTopicBank} onChange={e => setPreferTopicBank(e.target.checked)} />
                  优先从选题库取题（按子主题匹配）
                </label>
              </div>
            )}

            {/* AI 模式：继承全局上下文 */}
            {(mode === 'ai' || mode === 'mixed') && (
              <div>
                <label className="label">排期依据（来自顶部全局上下文）</label>
                <div className="p-3 rounded-xl bg-warm-50 border border-warm-100 text-sm text-ink-700 space-y-1">
                  <div>行业：{industryLabel(industry)}</div>
                  <div>产品：{productName || '未选'} · 客户：{personaName || '未选'}</div>
                </div>
                <div className="text-xs text-ink-400 mt-1">
                  AI 会读懂你的产品和画像，生成有差异度、节奏分明的 {days * topicsPerDay} 个主题
                </div>

                {/* v6.7 P1-1：智能模式额外参数（节奏 + 竞品热点） */}
                <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-coral-50 to-warm-50 border border-coral-200">
                  <div className="text-xs font-medium text-ink-700 mb-2">🧠 智能排期增强</div>
                  <div className="space-y-2">
                    <div>
                      <label className="text-xs text-ink-500">内容节奏模型</label>
                      <select
                        value={rhythmModel}
                        onChange={e => setRhythmModel(e.target.value as any)}
                        className="input mt-1 text-sm"
                      >
                        <option value="balanced">⚖️ 均衡（科普/案例/痛点/经验各 25%）</option>
                        <option value="aggressive_growth">🚀 涨粉冲量（情绪 + 痛点钩子优先）</option>
                        <option value="brand_trust">🛡️ 品牌信任（专业干货 + 真实案例为主）</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-ink-600">
                      <input
                        type="checkbox"
                        checked={preferTopicBank}
                        onChange={e => setPreferTopicBank(e.target.checked)}
                        className="rounded text-coral-600"
                      />
                      <span>优先从选题库取题（储量不够时 AI 补全）</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-ink-600">
                      <input
                        type="checkbox"
                        checked={useCompetitorTrends}
                        onChange={e => setUseCompetitorTrends(e.target.checked)}
                        className="rounded text-coral-600"
                      />
                      <span>结合我已订阅的竞品近 30 天热点（提取行业热度方向，不抄标题）</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* 模板模式也支持选题库 */}
            {mode === 'template' && (
              <label className="flex items-center gap-2 cursor-pointer text-xs text-ink-600">
                <input type="checkbox" checked={preferTopicBank} onChange={e => setPreferTopicBank(e.target.checked)} className="rounded text-coral-600" />
                <span>每个子主题槽位优先从选题库取题</span>
              </label>
            )}

            {/* 模板模式：选模板 */}
            {mode === 'template' && (
              <div>
                <label className="label">选一个周模板（推荐排序）</label>
                {templatesLoading ? (
                  <div className="p-6 text-center text-sm text-ink-400">正在加载模板…</div>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-auto pr-1">
                    {templates.map(t => (
                      <div key={t.id}
                        onClick={() => setTemplateId(t.id)}
                        className={`p-3 rounded-xl border cursor-pointer transition ${templateId === t.id ? 'border-coral-400 bg-coral-50' : 'border-warm-200 hover:border-warm-300'}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-medium text-ink-700 text-sm">
                            {templateId === t.id ? '✓ ' : ''}{t.name}
                          </div>
                          {t.recommended && <span className="tag tag-coral text-xs">推荐</span>}
                        </div>
                        <div className="text-xs text-ink-500 mt-1">{t.description}</div>
                        <div className="text-xs text-ink-400 mt-1">
                          7 天节奏：{t.days.slice(0, 3).map(d => d.hint || d.subTheme).join(' → ')} → ...
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 竞品混合模式：选竞品笔记 */}
            {mode === 'mixed' && (
              <div>
                <label className="label">选要仿写的竞品笔记（最多 {days * topicsPerDay} 条）</label>
                {compLoading ? (
                  <div className="p-6 text-center text-sm text-ink-400">正在加载竞品笔记…</div>
                ) : compNotes.length === 0 ? (
                  <div className="p-3 rounded-xl bg-warm-50 text-xs text-ink-500 text-center">
                    暂无竞品笔记，请先到「竞品监控」添加账号并抓取
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-auto pr-1">
                    {compNotes.map(n => {
                      const picked = pickedCompNoteIds.includes(n.note_id)
                      const disabled = !picked && pickedCompNoteIds.length >= days * topicsPerDay
                      return (
                        <label key={n.note_id}
                          className={`flex items-start gap-2 p-2 rounded-lg border text-sm transition cursor-pointer ${picked ? 'bg-coral-50 border-coral-300' : 'border-warm-200'} ${disabled ? 'opacity-40 cursor-not-allowed' : 'hover:border-warm-300'}`}
                        >
                          <input
                            type="checkbox"
                            checked={picked}
                            disabled={disabled}
                            onChange={() => {
                              if (picked) setPickedCompNoteIds(arr => arr.filter(x => x !== n.note_id))
                              else if (!disabled) setPickedCompNoteIds(arr => [...arr, n.note_id])
                            }}
                            className="mt-0.5"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-ink-700 line-clamp-1 text-sm">{n.title}</div>
                            <div className="text-xs text-ink-400 mt-0.5">来自：{n.account_nickname}</div>
                          </div>
                        </label>
                      )
                    })}
                  </div>
                )}
                <div className="text-xs text-ink-400 mt-1">
                  已选 {pickedCompNoteIds.length} 条 · 剩余 {days * topicsPerDay - pickedCompNoteIds.length} 个 slot 由 AI 生成
                </div>
              </div>
            )}
          </div>

          {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg mt-3">{error}</div>}

          <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-warm-100">
            <button onClick={onClose} className="btn-secondary">取消</button>
            <button onClick={submit} disabled={submitting} className="btn-primary">
              {submitting ? '排期中…' : `开始排期（${days * topicsPerDay} 篇）`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── 当日排期 · 按子主题分组列表 ─────────────────────────────────────────────
function DayPlanGroupedList({
  items,
  canGenerate,
  onGenerateOne,
}: {
  items: CalendarPlanItem[]
  canGenerate: boolean
  onGenerateOne: (idx: number) => void
}) {
  const [showGate, setShowGate] = useState(false)

  const groups = useMemo(() => {
    const map = new Map<string, { label: string; entries: { idx: number; item: CalendarPlanItem }[] }>()
    items.forEach((item, idx) => {
      const key = item.subThemeLabel || item.subTheme || '其他'
      if (!map.has(key)) map.set(key, { label: key, entries: [] })
      map.get(key)!.entries.push({ idx, item })
    })
    return [...map.values()]
  }, [items])

  const handleGenerate = (idx: number) => {
    if (!canGenerate) {
      setShowGate(true)
      return
    }
    onGenerateOne(idx)
  }

  const sourceBadge = (source?: string) =>
    source === 'industry_template' ? { text: '📋 模板', cls: 'bg-coral-50 text-coral-700' } :
    source === 'topic_bank' ? { text: '📚 选题库', cls: 'bg-emerald-50 text-emerald-700' } :
    source === 'ai' ? { text: '🤖 AI', cls: 'bg-coral-50 text-coral-700' } :
    source === 'competitor' ? { text: '🎯 仿写', cls: 'bg-amber-50 text-amber-700' } :
    null

  return (
    <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
      {groups.map(group => (
        <div key={group.label}>
          <div className="text-xs font-semibold text-morandi-600 mb-2 sticky top-0 bg-white py-1">
            {group.label}
            <span className="text-ink-400 font-normal ml-1">({group.entries.length})</span>
          </div>
          <div className="space-y-2">
            {group.entries.map(({ idx, item }) => {
              const badge = sourceBadge(item.source)
              const isPending = !item.status || item.status === 'planned'
              return (
                <div key={idx} className="p-2.5 rounded-xl bg-warm-50 border border-warm-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-ink-700 line-clamp-2">{item.topic}</div>
                      <div className="flex gap-1.5 flex-wrap mt-1">
                        {badge && <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${badge.cls}`}>{badge.text}</span>}
                        <span className="text-[10px] text-ink-400">{item.scheduledTime || '10:00'} · {item.pageCount || 6} 页</span>
                      </div>
                    </div>
                    <span className={`tag text-[10px] shrink-0 ${
                      item.status === 'published' ? 'tag-coral' :
                      item.status === 'generated' ? 'tag-morandi' : 'tag'
                    }`}>
                      {item.status === 'published' ? '已发' : item.status === 'generated' ? '已生成' : '待生成'}
                    </span>
                  </div>
                  {isPending && (
                    <button
                      type="button"
                      onClick={() => handleGenerate(idx)}
                      className="btn-ghost text-xs w-full mt-2 justify-center"
                    >
                      ⚡ 生成本篇
                    </button>
                  )}
                  {item.status === 'generated' && item.noteId && (
                    <Link to={`/app/create/result/${item.noteId}`} className="btn-ghost text-xs w-full mt-2 justify-center">
                      查看笔记 →
                    </Link>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}
      <TierGateModal open={showGate} feature="scheduled" onClose={() => setShowGate(false)} />
    </div>
  )
}
