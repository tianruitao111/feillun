import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '@/lib/api'
import { useUserStore } from '@/store/user'
import { useWorkContextStore } from '@/store/workContext'

const INDUSTRIES = [
  { id: 'real_estate', label: '房产置业', desc: '新房 / 二手房 / 学区房' },
  { id: 'rental', label: '出租运营', desc: '托管 / 长租 / 公寓' },
  { id: 'beauty', label: '美业服饰', desc: '美容 / 美甲 / 穿搭' },
  { id: 'parenting', label: '母婴亲子', desc: '早教 / 孕产 / 用品' },
  { id: 'food', label: '餐饮美食', desc: '探店 / 食材 / 食谱' },
  { id: 'fitness', label: '健身运动', desc: '健身房 / 训练 / 营养' },
  { id: 'education', label: '教育培训', desc: '考研 / K12 / 兴趣班' },
  { id: 'lifestyle', label: '生活方式', desc: '家居 / 收纳 / 习惯养成' },
]

const TONES = [
  { id: 'professional', label: '专业理性', desc: '数据 + 干货，建立专业感' },
  { id: 'warm', label: '亲切朋友', desc: '像闺蜜聊天，拉近距离' },
  { id: 'pragmatic', label: '直接干脆', desc: '一针见血，节奏明快' },
  { id: 'storytelling', label: '故事化', desc: '场景 + 共鸣，引发讨论' },
]

const COVER_STYLES = [
  { id: 'real_photo', label: '真实照片感', desc: '场景 + 实拍质感' },
  { id: 'illustrated', label: '插画卡通', desc: '小红书爆款常用风格' },
  { id: 'minimal', label: '极简文字', desc: '大字标题 + 留白' },
  { id: 'auto', label: '智能匹配', desc: '让 AI 根据主题自动选' },
]

export default function Onboarding() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const quick = searchParams.get('quick') === '1'
  const user = useUserStore(s => s.user)
  const loadMe = useUserStore(s => s.loadMe)
  const applyContext = useWorkContextStore(s => s.applyContext)
  const hydrateWorkContext = useWorkContextStore(s => s.hydrate)
  const [step, setStep] = useState(0)
  const [industry, setIndustry] = useState('')
  const [productName, setProductName] = useState('')
  const [productCore, setProductCore] = useState('')
  const [personaName, setPersonaName] = useState('')
  const [personaPain, setPersonaPain] = useState('')
  const [personaRole, setPersonaRole] = useState('')
  const [personaAge, setPersonaAge] = useState('')
  const [aiPersonaLoading, setAiPersonaLoading] = useState(false)
  const [tone, setTone] = useState('professional')
  const [coverStyle, setCoverStyle] = useState('auto')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const steps = quick
    ? [
        { title: '你是哪一行？', subtitle: '选行业，AI 会用对应话术' },
        { title: '想要什么语气？', subtitle: '设定语气，马上写第一篇' },
      ]
    : [
        { title: '你是哪一行？', subtitle: '帮 AI 学会你行业的话术与视觉调性' },
        { title: '你卖什么？', subtitle: '一个产品档案，AI 帮你写一辈子卖点' },
        { title: '你想打动谁？', subtitle: '画像越清晰，转化越精准' },
        { title: '你想要什么风格？', subtitle: '语气 + 封面，定义你的"飞轮"调性' },
      ]

  const nextStep = () => {
    setError('')
    if (step === 0 && !industry) { setError('请选择一个行业'); return }
    if (!quick) {
      if (step === 1 && (!productName.trim() || !productCore.trim())) { setError('请填写产品名称和核心卖点'); return }
      if (step === 2 && (!personaName.trim() || !personaPain.trim())) { setError('请填写画像名称和核心痛点'); return }
    }
    if (step < steps.length - 1) {
      setStep(step + 1)
    } else {
      finish(false)
    }
  }

  const skipStep = () => {
    setError('')
    if (step < steps.length - 1) {
      setStep(step + 1)
    } else {
      finish(true)
    }
  }

  // 直接退出引导（不保存当前未完成的填写）
  const exitToDashboard = async () => {
    try {
      // 标记已看过引导，避免下次再弹（即便没填完）
      await api.put('/assets/style-preference', { onboardingCompleted: true })
    } catch {}
    navigate(quick ? '/app/create/express' : '/app/dashboard')
  }

  const finish = async (allowPartial = false) => {
    setError('')
    setSubmitting(true)
    try {
      // 1. 风格偏好 + 行业（只保存已填的字段，避免空字符串覆盖）
      const stylePayload: any = { onboardingCompleted: true }
      if (industry) stylePayload.industry = industry
      if (tone) stylePayload.tonePreference = tone
      if (coverStyle) stylePayload.coverStylePreference = coverStyle
      await api.put('/assets/style-preference', stylePayload)

      // 2. 创建首个产品档案（仅当填了）
      let createdProductId: number | null = null
      if (productName.trim() && productCore.trim()) {
        const pr = await api.post('/assets/products', {
          name: productName.trim(),
          industryId: industry || 'lifestyle',
          payload: { coreSelling: productCore.trim() },
        })
        createdProductId = pr.data?.product?.id ?? null
      }

      // 3. 创建首个客户画像（仅当填了）
      let createdPersonaId: number | null = null
      if (personaName.trim() && personaPain.trim()) {
        const personaPayload: Record<string, string> = { corePainPoint: personaPain.trim() }
        if (personaRole.trim()) personaPayload.role = personaRole.trim()
        if (personaAge.trim()) personaPayload.ageRange = personaAge.trim()
        const per = await api.post('/assets/personas', {
          name: personaName.trim(),
          industryId: industry || 'lifestyle',
          payload: personaPayload,
        })
        createdPersonaId = per.data?.persona?.id ?? null
      }

      // v6.8：写入全局工作上下文，全站功能自动继承
      await applyContext({
        industry: industry || null,
        productAssetId: createdProductId,
        personaAssetId: createdPersonaId,
      })

      await loadMe()
      await hydrateWorkContext()
      navigate(quick ? '/app/create/express' : '/app/dashboard')
    } catch (err: any) {
      if (allowPartial) {
        navigate(quick ? '/app/create/express' : '/app/dashboard')
      } else {
        setError(err?.response?.data?.message || '保存失败，请稍后重试')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const aiGeneratePersona = async () => {
    if (!productName.trim() || !productCore.trim()) {
      setError('请先在上一页填写产品名称和核心卖点')
      return
    }
    setError('')
    setAiPersonaLoading(true)
    try {
      const { data } = await api.post('/assets/personas/ai-generate', {
        productDraft: {
          productName: productName.trim(),
          coreSelling: productCore.trim(),
          industryId: industry,
        },
      })
      const draft = data.draft
      if (draft?.name) setPersonaName(draft.name)
      if (draft?.payload?.corePainPoint) setPersonaPain(draft.payload.corePainPoint)
      if (draft?.payload?.role) setPersonaRole(draft.payload.role)
      if (draft?.payload?.ageRange) setPersonaAge(draft.payload.ageRange)
    } catch (err: any) {
      setError(err?.response?.data?.message || 'AI 生成失败，请手动填写')
    } finally {
      setAiPersonaLoading(false)
    }
  }

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-9 h-9 rounded-xl bg-coral-gradient grid place-items-center text-white">飞</div>
          <span className="font-bold text-ink-700">飞轮笔记</span>
          <span className="ml-auto text-sm text-ink-400 mr-3">{user?.nickname}</span>
          <button
            type="button"
            onClick={exitToDashboard}
            className="text-sm text-ink-400 hover:text-ink-600 underline-offset-2 hover:underline"
            title="跳过引导，资料以后可在「资产中心」补充"
          >
            先逛逛 →
          </button>
        </div>

        <div className="card">
          <div className="card-body space-y-6">
            <div className="flex items-center gap-2">
              {steps.map((_, i) => (
                <div key={i} className="flex-1 flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full grid place-items-center text-xs font-medium transition ${
                    i <= step ? 'bg-coral-gradient text-white' : 'bg-warm-100 text-ink-400'
                  }`}>{i + 1}</div>
                  {i < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 ${i < step ? 'bg-coral-300' : 'bg-warm-100'}`} />
                  )}
                </div>
              ))}
            </div>

            <div>
              <h2 className="text-2xl font-bold text-ink-700">{steps[step].title}</h2>
              <p className="text-sm text-ink-400 mt-1">{steps[step].subtitle}</p>
            </div>

            {/* Step 0: industry */}
            {step === 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {INDUSTRIES.map(it => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setIndustry(it.id)}
                    className={`px-4 py-3 rounded-xl border text-left transition ${
                      industry === it.id ? 'border-coral-400 bg-coral-50' : 'border-warm-200 hover:border-warm-300 bg-white'
                    }`}
                  >
                    <div className={`font-medium ${industry === it.id ? 'text-coral-700' : 'text-ink-700'}`}>{it.label}</div>
                    <div className="text-xs text-ink-400 mt-0.5">{it.desc}</div>
                  </button>
                ))}
              </div>
            )}

            {/* Step 1: product（完整引导） */}
            {step === 1 && !quick && (
              <div className="space-y-4">
                <div>
                  <label className="label">产品/服务名称</label>
                  <input className="input" placeholder="例：海淀学区房三居 / 月子餐 28 天套餐" value={productName} onChange={e => setProductName(e.target.value)} />
                </div>
                <div>
                  <label className="label">一句话核心卖点</label>
                  <textarea className="textarea" placeholder="例：3 公里通勤北大附小，南北通透不临街，业主置换急售" value={productCore} onChange={e => setProductCore(e.target.value)} />
                </div>
                <div className="text-xs text-ink-400">完成后 AI 写笔记时会自动注入这些信息，无需每次重输。</div>
              </div>
            )}

            {/* Step 2: persona（完整引导） */}
            {step === 2 && !quick && (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-violet-50 border border-violet-100">
                  <div className="text-sm text-violet-800 mb-2">根据你在上一步填的产品，AI 可推导典型客户是谁</div>
                  <button
                    type="button"
                    onClick={aiGeneratePersona}
                    disabled={aiPersonaLoading}
                    className="btn-secondary text-sm w-full justify-center"
                  >
                    {aiPersonaLoading ? 'AI 分析中…' : '✨ AI 一键生成画像'}
                  </button>
                </div>
                <div>
                  <label className="label">画像名称</label>
                  <input className="input" placeholder="例：海淀双职工家庭 / 28-35 岁孕妈" value={personaName} onChange={e => setPersonaName(e.target.value)} />
                </div>
                <div>
                  <label className="label">他们最痛苦的一件事是？</label>
                  <textarea className="textarea" placeholder="例：每天通勤 1.5 小时，孩子明年上学只能拼学区" value={personaPain} onChange={e => setPersonaPain(e.target.value)} />
                </div>
                {(personaRole || personaAge) && (
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {personaAge && <div className="p-2 rounded-lg bg-warm-50 text-ink-600">年龄段：{personaAge}</div>}
                    {personaRole && <div className="p-2 rounded-lg bg-warm-50 text-ink-600">角色：{personaRole}</div>}
                  </div>
                )}
              </div>
            )}

            {/* 语气（快速引导 step1 / 完整引导 step3） */}
            {(quick ? step === 1 : step === 3) && (
              <div className="space-y-6">
                <div>
                  <div className="label">你希望 AI 用什么语气写？</div>
                  <div className="grid grid-cols-2 gap-3">
                    {TONES.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTone(t.id)}
                        className={`px-4 py-3 rounded-xl border text-left transition ${
                          tone === t.id ? 'border-coral-400 bg-coral-50' : 'border-warm-200 hover:border-warm-300 bg-white'
                        }`}
                      >
                        <div className={`font-medium ${tone === t.id ? 'text-coral-700' : 'text-ink-700'}`}>{t.label}</div>
                        <div className="text-xs text-ink-400 mt-0.5">{t.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {!quick && (
                <div>
                  <div className="label">你希望封面长什么样？</div>
                  <div className="grid grid-cols-2 gap-3">
                    {COVER_STYLES.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCoverStyle(c.id)}
                        className={`px-4 py-3 rounded-xl border text-left transition ${
                          coverStyle === c.id ? 'border-coral-400 bg-coral-50' : 'border-warm-200 hover:border-warm-300 bg-white'
                        }`}
                      >
                        <div className={`font-medium ${coverStyle === c.id ? 'text-coral-700' : 'text-ink-700'}`}>{c.label}</div>
                        <div className="text-xs text-ink-400 mt-0.5">{c.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                )}
              </div>
            )}

            {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>}

            <div className="flex items-center justify-between pt-2">
              <div>
                {step > 0 ? (
                  <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary">上一步</button>
                ) : <span />}
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={skipStep}
                  className="text-sm text-ink-400 hover:text-ink-600"
                  title="这一步可以稍后补"
                >
                  跳过此步
                </button>
                {step < steps.length - 1 ? (
                  <button type="button" onClick={nextStep} className="btn-primary">下一步</button>
                ) : (
                  <button type="button" onClick={() => finish(false)} disabled={submitting} className="btn-primary">
                    {submitting ? '保存中…' : '完成，开始创作'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
