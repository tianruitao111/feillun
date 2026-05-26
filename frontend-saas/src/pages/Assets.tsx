import { useEffect, useState } from 'react'
import api from '@/lib/api'
import type { SaasAsset, StylePreference } from '@/lib/types'
import { useWorkContextStore } from '@/store/workContext'
import ProductResearchWizard from '@/components/ProductResearchWizard'

type Tab = 'product' | 'persona' | 'preference'

const INDUSTRY_OPTIONS = [
  { id: 'real_estate', label: '房产置业', hasOverlay: true },
  { id: 'rental', label: '出租运营', hasOverlay: true },
  { id: 'beauty', label: '美业服饰', hasOverlay: false },
  { id: 'parenting', label: '母婴亲子', hasOverlay: false },
  { id: 'food', label: '餐饮美食', hasOverlay: false },
  { id: 'fitness', label: '健身运动', hasOverlay: false },
  { id: 'education', label: '教育培训', hasOverlay: false },
  { id: 'lifestyle', label: '生活方式', hasOverlay: false },
]

export default function Assets() {
  const [tab, setTab] = useState<Tab>('product')

  return (
    <div className="p-8 max-w-7xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-ink-700">🧬 资产中心</h1>
        <p className="text-sm text-ink-400 mt-1">填得越完整，AI 越懂你的生意 · 在顶部「切换上下文」选定当前产品与客户，全站自动继承</p>
      </header>

      <div className="flex gap-2 mb-6 p-1 bg-warm-100 rounded-xl w-fit">
        <TabBtn label="产品/服务" active={tab === 'product'} onClick={() => setTab('product')} />
        <TabBtn label="客户画像" active={tab === 'persona'} onClick={() => setTab('persona')} />
        <TabBtn label="风格偏好" active={tab === 'preference'} onClick={() => setTab('preference')} />
      </div>

      {tab === 'product' && <AssetList type="product" />}
      {tab === 'persona' && <AssetList type="persona" />}
      {tab === 'preference' && <Preference />}
    </div>
  )
}

function TabBtn({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-5 py-2 rounded-lg text-sm font-medium transition ${
        active ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500 hover:text-ink-700'
      }`}
    >
      {label}
    </button>
  )
}

function AssetList({ type }: { type: 'product' | 'persona' }) {
  const [items, setItems] = useState<SaasAsset[]>([])
  const [editing, setEditing] = useState<SaasAsset | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const [loading, setLoading] = useState(true)
  const { productAssetId, personaAssetId, setProduct, setPersona, hydrate, industry } = useWorkContextStore()
  const activeId = type === 'product' ? productAssetId : personaAssetId

  const endpoint = type === 'product' ? '/assets/products' : '/assets/personas'
  const key = type === 'product' ? 'products' : 'personas'
  const label = type === 'product' ? '产品/服务档案' : '客户画像'

  const load = () => {
    setLoading(true)
    api.get(endpoint).then(r => { setItems(r.data[key] || []); setLoading(false) })
  }
  useEffect(load, [endpoint])

  const handleCloseEditor = () => {
    setShowNew(false)
    setEditing(null)
    load()
    hydrate()
  }

  const handleSetActive = async (id: number) => {
    if (type === 'product') await setProduct(id)
    else await setPersona(id)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除？')) return
    await api.delete(`${endpoint}/${id}`)
    load()
    hydrate()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-ink-500">共 <span className="text-ink-700 font-medium">{items.length}</span> 个{label}</div>
        <div className="flex gap-2">
          {type === 'persona' && (
            <button onClick={() => setShowTemplates(true)} className="btn-secondary text-sm">📋 从模板</button>
          )}
          <button onClick={() => setShowNew(true)} className="btn-primary">＋ 新建{label}</button>
        </div>
      </div>

      {loading ? (
        <div className="text-center text-ink-400 py-12">加载中…</div>
      ) : items.length === 0 ? (
        <div className="card">
          <div className="card-body text-center py-12">
            <div className="text-5xl mb-3">{type === 'product' ? '📦' : '👤'}</div>
            <h3 className="text-lg font-bold text-ink-700 mb-1">还没有{label}</h3>
            <p className="text-sm text-ink-400 mb-4">
              {type === 'product' ? 'AI 写笔记时会自动注入产品卖点，无需重复输入' : 'AI 会按画像定制语气、痛点切入'}
            </p>
            <button onClick={() => setShowNew(true)} className="btn-primary">立即创建</button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {items.map(it => {
            const completeness = calculateCompleteness(it, type)
            return (
              <div key={it.id} className="card hover:shadow-warm transition">
                <div className="card-body">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-ink-700 flex-1">{it.name}</h3>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {activeId === it.id && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-coral-100 text-coral-700">当前上下文</span>
                      )}
                      {it.industryId && (
                        <span className="tag-morandi">
                          {INDUSTRY_OPTIONS.find(o => o.id === it.industryId)?.label || it.industryId}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-ink-400">完整度</span>
                      <span className={completeness >= 60 ? 'text-coral-600' : 'text-ink-500'}>
                        {completeness}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-warm-100 rounded overflow-hidden">
                      <div className="h-full bg-coral-gradient transition-all" style={{ width: `${completeness}%` }} />
                    </div>
                  </div>

                  <div className="space-y-1.5 mb-3">
                    {summarizePayload(it.payload || {}, type).map((line, i) => (
                      <div key={i} className="text-xs text-ink-500 line-clamp-1">{line}</div>
                    ))}
                  </div>

                  <div className="flex gap-2 pt-3 border-t border-warm-100">
                    {activeId !== it.id && (
                      <button onClick={() => handleSetActive(it.id)} className="btn-ghost text-xs flex-1 text-coral-600">
                        设为当前
                      </button>
                    )}
                    <button onClick={() => setEditing(it)} className="btn-ghost text-xs flex-1">编辑</button>
                    <button onClick={() => handleDelete(it.id)} className="btn-ghost text-xs text-coral-600 hover:bg-coral-50">删除</button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {(showNew || editing) && (
        <AssetEditor
          type={type}
          asset={editing}
          onClose={handleCloseEditor}
        />
      )}

      {showTemplates && type === 'persona' && (
        <PersonaTemplateModal
          defaultIndustry={industry}
          onClose={() => setShowTemplates(false)}
          onCreated={() => { setShowTemplates(false); load(); hydrate() }}
        />
      )}
    </div>
  )
}

// ── 产品 / 画像 字段定义 ────────────────────────────────────────────────
const PRODUCT_L1 = [
  { key: 'coreSelling', label: '一句话核心卖点', placeholder: '例：3 公里通勤北大附小，南北通透，业主置换急售', required: true },
] as const

const PRODUCT_L2 = [
  { key: 'targetUser', label: '目标用户', placeholder: '例：海淀双职工孕妈、刚毕业的应届生' },
  { key: 'serviceRegion', label: '服务地域', placeholder: '例：北京海淀 / 上海静安 / 全国线上' },
  { key: 'priceRange', label: '价格区间', placeholder: '例：800-1200 万 / 月均 6800-8800' },
  { key: 'uniqueAdvantage', label: '唯一差异化点', placeholder: '例：免税房 + 业主已置换可议价 5%' },
] as const

const PRODUCT_L2_ARRAYS = [
  { key: 'sellingPoints', label: '细分卖点（3-5 条）', placeholder: '例：3 公里通勤北大附小' },
  { key: 'typicalScenarios', label: '典型使用场景（3 个）', placeholder: '例：孩子明年上学的家庭' },
  { key: 'commonObjections', label: '客户最常见的顾虑（3 个）', placeholder: '例：楼龄偏大' },
] as const

const PERSONA_L1 = [] as const

type CustomerPain = {
  title: string
  desc: string
  severity: '高' | '中' | '低'
  triggerScenario: string
  contentAngle: string
}

const EMPTY_PAIN = (): CustomerPain => ({
  title: '',
  desc: '',
  severity: '中',
  triggerScenario: '',
  contentAngle: '',
})

function syncPayloadPains(payload: Record<string, any>): Record<string, any> {
  const pains = Array.isArray(payload.customerPains) ? payload.customerPains : []
  if (pains.some((p: CustomerPain) => p?.desc?.trim())) return payload
  if (payload.corePainPoint?.trim()) {
    return {
      ...payload,
      customerPains: [{ ...EMPTY_PAIN(), title: '核心痛点', desc: payload.corePainPoint, severity: '高' }],
    }
  }
  return { ...payload, customerPains: pains.length ? pains : [] }
}

function painsToPayloadPatch(pains: CustomerPain[]) {
  const valid = pains.filter(p => p.desc.trim()).slice(0, 7)
  return {
    customerPains: valid,
    corePainPoint: valid[0]?.desc || '',
    secondaryPains: valid.slice(1, 4).map(p => p.desc).filter(Boolean),
    contentAngles: valid.map(p => p.contentAngle).filter(Boolean).slice(0, 5),
    commonObjections: valid.slice(0, 3).map(p => p.title || p.desc).filter(Boolean),
  }
}

function PersonaPainEditor({
  industry,
  payload,
  onChange,
  insightMeta,
}: {
  industry: string
  payload: Record<string, any>
  onChange: (patch: Record<string, any>) => void
  insightMeta?: { used?: boolean; status?: string; ageDays?: number | null; painsSource?: string }
}) {
  const [chips, setChips] = useState<Array<{ label: string; pain: CustomerPain }>>([])
  const [loading, setLoading] = useState(false)

  const pains: CustomerPain[] = Array.isArray(payload.customerPains)
    ? payload.customerPains.map((p: CustomerPain) => ({ ...EMPTY_PAIN(), ...p }))
    : []

  useEffect(() => {
    if (!industry) return
    setLoading(true)
    api.get(`/assets/personas/pain-library?industry=${encodeURIComponent(industry)}`)
      .then(r => setChips(r.data.library?.chips || []))
      .catch(() => setChips([]))
      .finally(() => setLoading(false))
  }, [industry])

  const updatePains = (next: CustomerPain[]) => onChange(painsToPayloadPatch(next))

  const addPain = (seed?: Partial<CustomerPain>) => {
    updatePains([...pains, { ...EMPTY_PAIN(), ...seed }])
  }

  const updatePain = (idx: number, patch: Partial<CustomerPain>) => {
    const next = pains.map((p, i) => (i === idx ? { ...p, ...patch } : p))
    updatePains(next)
  }

  const removePain = (idx: number) => updatePains(pains.filter((_, i) => i !== idx))

  const addChip = (chip: { label: string; pain: CustomerPain }) => {
    const exists = pains.some(p => p.desc === chip.pain.desc && p.title === chip.pain.title)
    if (exists) return
    updatePains([...pains, { ...EMPTY_PAIN(), ...chip.pain }])
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-coral-700">🎯 客户痛点清单（L1 必填）</div>
          <div className="text-xs text-ink-400 mt-0.5">至少填 1 条，建议 3–5 条 · 8 行业统一结构</div>
        </div>
        {insightMeta?.used && (
          <span className="text-xs px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 shrink-0">
            已融合行业洞察{insightMeta.ageDays != null ? ` · ${insightMeta.ageDays} 天前` : ''}
          </span>
        )}
        {!insightMeta?.used && industry && industry !== 'lifestyle' && insightMeta?.status === 'not_found' && (
          <span className="text-xs px-2 py-1 rounded-lg bg-warm-50 text-ink-500 border border-warm-100 shrink-0">
            暂无洞察报告，已用行业预设
          </span>
        )}
      </div>

      {chips.length > 0 && (
        <div>
          <div className="text-xs text-ink-500 mb-2">{loading ? '加载快捷痛点…' : '快捷添加（点击即填入）'}</div>
          <div className="flex flex-wrap gap-2">
            {chips.map(chip => (
              <button
                key={chip.label}
                type="button"
                onClick={() => addChip(chip)}
                className="text-xs px-2.5 py-1 rounded-full border border-coral-200 text-coral-700 hover:bg-coral-50 transition"
              >
                + {chip.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-3">
        {pains.map((pain, idx) => (
          <div key={idx} className="p-3 rounded-xl border border-warm-200 bg-white space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-ink-500">痛点 {idx + 1}{idx === 0 ? ' · 核心' : ''}</span>
              <button type="button" onClick={() => removePain(idx)} className="text-xs text-coral-500 hover:underline">删除</button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                className="input text-sm col-span-2"
                placeholder="痛点标题（8字内）"
                value={pain.title}
                onChange={e => updatePain(idx, { title: e.target.value })}
              />
              <select
                className="input text-sm"
                value={pain.severity}
                onChange={e => updatePain(idx, { severity: e.target.value as CustomerPain['severity'] })}
              >
                <option value="高">高</option>
                <option value="中">中</option>
                <option value="低">低</option>
              </select>
            </div>
            <textarea
              className="textarea text-sm"
              rows={2}
              placeholder="具体描述：这名客户正在经历什么？（必填）"
              value={pain.desc}
              onChange={e => updatePain(idx, { desc: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                className="input text-sm"
                placeholder="触发场景"
                value={pain.triggerScenario}
                onChange={e => updatePain(idx, { triggerScenario: e.target.value })}
              />
              <input
                className="input text-sm"
                placeholder="内容切入角度"
                value={pain.contentAngle}
                onChange={e => updatePain(idx, { contentAngle: e.target.value })}
              />
            </div>
          </div>
        ))}
      </div>

      {pains.length < 7 && (
        <button type="button" onClick={() => addPain()} className="text-sm text-coral-600 hover:underline">
          + 添加一条痛点
        </button>
      )}
    </div>
  )
}

const PERSONA_L2 = [
  { key: 'ageRange', label: '年龄段', placeholder: '例：30-38' },
  { key: 'gender', label: '性别特征', placeholder: '例：女性为主 / 夫妻联合决策' },
  { key: 'role', label: '角色/身份', placeholder: '例：双职工家长 / 焦虑型房东' },
  { key: 'primaryMotivation', label: '核心驱动力', placeholder: '例：想彻底省心，不再自己管' },
  { key: 'primaryBarrier', label: '最大阻力', placeholder: '例：怕托管公司不靠谱' },
  { key: 'decisionScenario', label: '决策场景', placeholder: '例：周末带娃看房 / 连续空置 2 个月' },
  { key: 'budgetSensitivity', label: '价格敏感度', placeholder: '例：总价敏感，月供可承受' },
] as const

const PERSONA_L2_ARRAYS = [
  { key: 'commonObjections', label: '常见顾虑（2-3 条）', placeholder: '例：楼龄太老不敢买' },
  { key: 'contentAngles', label: '内容切入角度', placeholder: '例：避坑指南 / 真实案例' },
  { key: 'preferredPlatforms', label: '常用平台', placeholder: '例：小红书' },
  { key: 'hashtagAffinity', label: '常看的话题', placeholder: '例：海淀学区' },
] as const

function AssetEditor({ type, asset, onClose }: { type: 'product' | 'persona'; asset: SaasAsset | null; onClose: () => void }) {
  const { productAssetId, industry: ctxIndustry } = useWorkContextStore()
  const [name, setName] = useState(asset?.name || '')
  const [industry, setIndustry] = useState(asset?.industryId || ctxIndustry || '')
  const [payload, setPayload] = useState<Record<string, any>>(
    () => (type === 'persona' ? syncPayloadPains(asset?.payload || {}) : (asset?.payload || {})),
  )
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [products, setProducts] = useState<SaasAsset[]>([])
  const [aiProductId, setAiProductId] = useState<number | ''>(productAssetId || '')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSegments, setAiSegments] = useState<Array<{ index: number; segmentName: string; coreProfile?: string }>>([])
  const [aiSegmentIndex, setAiSegmentIndex] = useState(0)
  const [aiInsightMeta, setAiInsightMeta] = useState<{ used?: boolean; status?: string; ageDays?: number | null } | null>(null)

  const endpoint = type === 'product' ? '/assets/products' : '/assets/personas'
  const label = type === 'product' ? '产品/服务' : '客户画像'

  const L1Fields = type === 'product' ? PRODUCT_L1 : PERSONA_L1
  const L2Fields = type === 'product' ? PRODUCT_L2 : PERSONA_L2
  const L2Arrays = type === 'product' ? PRODUCT_L2_ARRAYS : PERSONA_L2_ARRAYS

  useEffect(() => {
    if (type !== 'persona') return
    api.get('/assets/products').then(r => {
      const list = r.data.products || []
      setProducts(list)
      if (!aiProductId && list.length > 0) {
        const pick = productAssetId && list.some((p: SaasAsset) => p.id === productAssetId)
          ? productAssetId
          : list[0].id
        setAiProductId(pick)
      }
    }).catch(() => {})
  }, [type, productAssetId])

  const applyPersonaDraft = (draft: any) => {
    if (draft?.name) setName(draft.name)
    if (draft?.industryId) setIndustry(draft.industryId)
    if (draft?.payload) {
      setPayload(prev => syncPayloadPains({ ...prev, ...draft.payload }))
      setShowAdvanced(true)
    }
    if (draft?.insight) setAiInsightMeta(draft.insight)
    if (Array.isArray(draft?.segments) && draft.segments.length > 1) {
      setAiSegments(draft.segments)
    }
  }

  const selectedAiProduct = products.find(p => p.id === aiProductId)

  const runAiGenerate = async (segmentIndex = aiSegmentIndex) => {
    setError('')
    setAiLoading(true)
    try {
      const body: Record<string, unknown> = { segmentIndex }
      if (aiProductId) body.productAssetId = aiProductId
      const { data } = await api.post('/assets/personas/ai-generate', body)
      const draft = data.draft
      if (draft?.name) setName(draft.name)
      if (draft?.industryId) setIndustry(draft.industryId)
      if (draft?.payload) {
        setPayload(prev => syncPayloadPains({ ...prev, ...draft.payload }))
        setShowAdvanced(true)
      }
      if (draft?.insight) setAiInsightMeta(draft.insight)
      if (Array.isArray(draft?.segments) && draft.segments.length > 1) {
        setAiSegments(draft.segments)
        setAiSegmentIndex(segmentIndex)
      } else {
        setAiSegments([])
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'AI 生成失败')
    } finally {
      setAiLoading(false)
    }
  }

  const setField = (k: string, v: any) => setPayload(p => ({ ...p, [k]: v }))
  const setArrayField = (k: string, idx: number, v: string) => {
    setPayload(p => {
      const arr = Array.isArray(p[k]) ? [...p[k]] : []
      arr[idx] = v
      return { ...p, [k]: arr.filter((x, i) => i !== idx || x !== '') }
    })
  }
  const addArrayItem = (k: string) => {
    setPayload(p => ({ ...p, [k]: [...(Array.isArray(p[k]) ? p[k] : []), ''] }))
  }
  const removeArrayItem = (k: string, idx: number) => {
    setPayload(p => ({ ...p, [k]: (p[k] || []).filter((_: any, i: number) => i !== idx) }))
  }

  const save = async () => {
    setError('')
    if (!name.trim()) { setError('请填写名称'); return }
    if (type === 'persona') {
      const pains = Array.isArray(payload.customerPains) ? payload.customerPains : []
      if (!pains.some((p: CustomerPain) => p?.desc?.trim()) && !payload.corePainPoint?.trim()) {
        setError('请至少填写 1 条客户痛点')
        return
      }
    }
    const missingL1 = L1Fields.filter(f => f.required && !payload[f.key])
    if (missingL1.length > 0) {
      setError(`请填写：${missingL1.map(f => f.label).join('、')}`); return
    }
    setSaving(true)
    try {
      const savePayload = type === 'persona' ? syncPayloadPains(payload) : payload
      if (asset) {
        await api.put(`${endpoint}/${asset.id}`, { name, industryId: industry || null, payload: savePayload })
      } else {
        await api.post(endpoint, { name, industryId: industry || null, payload: savePayload })
      }
      onClose()
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center px-4 py-8 overflow-y-auto">
      <div className="card w-full max-w-2xl my-auto">
        <div className="card-body">
          <h2 className="text-xl font-bold text-ink-700 mb-1">{asset ? '编辑' : '新建'}{label}</h2>
          <p className="text-sm text-ink-400 mb-5">AI 会在每次生成时自动注入这些信息，无需每次重输</p>

          <div className="space-y-5">
            {/* —— 基础信息 —— */}
            <div className="space-y-4">
              <div>
                <label className="label">名称 <span className="text-coral-500">*</span></label>
                <input
                  className="input"
                  placeholder={type === 'product' ? '例：海淀学区房三居 / 月子餐 28 天套餐' : '例：海淀双职工孕妈 / 刚毕业留学生'}
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="label">行业</label>
                <div className="grid grid-cols-4 gap-2">
                  {INDUSTRY_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIndustry(opt.id)}
                      className={`px-3 py-2 rounded-lg border text-sm transition relative ${
                        industry === opt.id ? 'border-coral-400 bg-coral-50 text-coral-700' : 'border-warm-200 text-ink-600 hover:border-warm-300'
                      }`}
                    >
                      {opt.label}
                      {opt.hasOverlay && (
                        <span className="absolute top-0.5 right-0.5 text-[10px] text-emerald-600" title="该行业有深度知识库">●</span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-ink-400 mt-1">绿点 = 该行业有深度知识库（公式 + 话术 + 视觉调性）</div>
              </div>
            </div>

            {type === 'persona' && !asset && (
              <div className="space-y-3">
                {products.length > 0 ? (
                  <>
                    <select
                      className="input text-sm"
                      value={aiProductId}
                      onChange={e => setAiProductId(e.target.value ? Number(e.target.value) : '')}
                    >
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                    {selectedAiProduct && (
                      <ProductResearchWizard
                        productId={selectedAiProduct.id}
                        productName={selectedAiProduct.name}
                        industryId={selectedAiProduct.industryId || industry}
                        onPersonaDraft={applyPersonaDraft}
                      />
                    )}
                    <details className="text-xs text-ink-500">
                      <summary className="cursor-pointer hover:text-ink-700">快捷：跳过研究向导，直接 AI 生成</summary>
                      <div className="mt-2 p-3 rounded-lg bg-violet-50/60 border border-violet-100 space-y-2">
                        <button
                          type="button"
                          onClick={() => runAiGenerate()}
                          disabled={aiLoading}
                          className="btn-secondary text-sm w-full justify-center"
                        >
                          {aiLoading ? 'AI 分析中…' : '✨ 快速 AI 生成（不含新洞察）'}
                        </button>
                        {aiSegments.length > 1 && (
                          <div className="flex flex-wrap gap-2">
                            {aiSegments.map(seg => (
                              <button
                                key={seg.index}
                                type="button"
                                onClick={() => runAiGenerate(seg.index)}
                                disabled={aiLoading}
                                className="text-xs px-2 py-1 rounded-lg border border-violet-200"
                              >
                                {seg.segmentName}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </details>
                  </>
                ) : (
                  <div className="text-xs text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                    请先在「产品/服务」Tab 创建一个产品档案，才能做市场研究并推导客户是谁
                  </div>
                )}
              </div>
            )}

            {/* —— L1 必填 —— */}
            <div className="space-y-4 p-4 rounded-xl bg-coral-50/50 border border-coral-100">
              {type === 'persona' ? (
                <PersonaPainEditor
                  industry={industry}
                  payload={payload}
                  insightMeta={aiInsightMeta || payload._aiMeta}
                  onChange={patch => setPayload(p => syncPayloadPains({ ...p, ...patch }))}
                />
              ) : (
                <>
                  <div className="text-sm font-medium text-coral-700">🎯 L1 必填（30 秒填完即可开始用）</div>
                  {L1Fields.map(f => (
                    <div key={f.key}>
                      <label className="label">
                        {f.label} {f.required && <span className="text-coral-500">*</span>}
                      </label>
                      <textarea
                        className="textarea text-sm"
                        rows={2}
                        placeholder={f.placeholder}
                        value={payload[f.key] || ''}
                        onChange={e => setField(f.key, e.target.value)}
                      />
                    </div>
                  ))}
                </>
              )}
            </div>

            {/* —— L2 可选 —— */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="w-full text-left p-4 rounded-xl bg-morandi-50/50 border border-morandi-100 hover:bg-morandi-50 transition flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-medium text-morandi-700">✨ L2 可选（每个字段都让 AI 写得更准）</div>
                  <div className="text-xs text-ink-400 mt-0.5">
                    已填 {countFilledL2(payload, L2Fields, L2Arrays)} / {L2Fields.length + L2Arrays.length} 项
                  </div>
                </div>
                <span className="text-ink-400">{showAdvanced ? '▲ 收起' : '▼ 展开'}</span>
              </button>

              {showAdvanced && (
                <div className="space-y-4 mt-3 p-4 border border-warm-100 rounded-xl">
                  {L2Fields.map(f => (
                    <div key={f.key}>
                      <label className="label">{f.label}</label>
                      <input
                        className="input"
                        placeholder={f.placeholder}
                        value={payload[f.key] || ''}
                        onChange={e => setField(f.key, e.target.value)}
                      />
                    </div>
                  ))}

                  {L2Arrays.map(f => {
                    const arr = Array.isArray(payload[f.key]) ? payload[f.key] : []
                    return (
                      <div key={f.key}>
                        <label className="label">{f.label}</label>
                        <div className="space-y-2">
                          {arr.map((v: string, i: number) => (
                            <div key={i} className="flex gap-2">
                              <input
                                className="input flex-1"
                                placeholder={f.placeholder}
                                value={v}
                                onChange={e => setArrayField(f.key, i, e.target.value)}
                              />
                              <button
                                type="button"
                                onClick={() => removeArrayItem(f.key, i)}
                                className="px-2 text-coral-500 hover:bg-coral-50 rounded"
                              >✕</button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => addArrayItem(f.key)}
                            className="text-sm text-coral-600 hover:underline"
                          >+ 添加一条</button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>}
          </div>

          <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-warm-100">
            <button onClick={onClose} className="btn-secondary">取消</button>
            <button onClick={save} disabled={saving} className="btn-primary">{saving ? '保存中…' : '保存'}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Preference() {
  const [pref, setPref] = useState<StylePreference | null>(null)
  const [forbiddenWords, setForbiddenWords] = useState<string[]>([])
  const [preferredTopicSeeds, setPreferredTopicSeeds] = useState<string[]>([])
  const [coverContentForm, setCoverContentForm] = useState<string>('smart')
  const [learned, setLearned] = useState<any>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/assets/style-preference').then(r => {
      const p = r.data.preference || {}
      setPref(p)
      setForbiddenWords(Array.isArray(p.forbiddenWords) ? p.forbiddenWords : [])
      setPreferredTopicSeeds(Array.isArray(p.preferredTopicSeeds) ? p.preferredTopicSeeds : [])
      setCoverContentForm(p.coverContentForm || 'smart')
    })
    api.get('/assets/ai-learned').then(r => setLearned(r.data.learned))
  }, [])

  const save = async () => {
    if (!pref) return
    setSaving(true)
    await api.put('/assets/style-preference', {
      ...pref,
      forbiddenWords,
      preferredTopicSeeds,
      coverContentForm,
    } as any)
    setSaving(false)
  }

  if (!pref) return <div className="text-center text-ink-400 py-12">加载中…</div>

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="card-body space-y-5">
          <h2 className="font-bold text-ink-700">风格偏好</h2>

          <div>
            <label className="label">行业</label>
            <div className="grid grid-cols-4 gap-2">
              {INDUSTRY_OPTIONS.map(opt => (
                <button
                  key={opt.id}
                  onClick={() => setPref({ ...pref, industry: opt.id })}
                  className={`px-3 py-2 rounded-lg border text-sm transition relative ${
                    pref.industry === opt.id ? 'border-coral-400 bg-coral-50 text-coral-700' : 'border-warm-200 text-ink-600 hover:border-warm-300'
                  }`}
                >
                  {opt.label}
                  {opt.hasOverlay && <span className="absolute top-0.5 right-0.5 text-[10px] text-emerald-600">●</span>}
                </button>
              ))}
            </div>
            <div className="text-xs text-ink-400 mt-1">绿点 = 该行业有深度知识库（房产、出租已上线，其它陆续加）</div>
          </div>

          <div>
            <label className="label">语气偏好</label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'professional', label: '专业理性' },
                { id: 'warm', label: '亲切朋友' },
                { id: 'pragmatic', label: '直接干脆' },
                { id: 'storytelling', label: '故事化' },
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setPref({ ...pref, tonePreference: t.id })}
                  className={`px-3 py-2 rounded-lg border text-sm transition ${
                    pref.tonePreference === t.id ? 'border-coral-400 bg-coral-50 text-coral-700' : 'border-warm-200 text-ink-600 hover:border-warm-300'
                  }`}
                >{t.label}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">封面风格</label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'smart', label: '智能匹配', desc: '推荐：AI 按公式选' },
                { id: 'bigtext', label: '极简大字', desc: '强标题、留白' },
                { id: 'checklist', label: '清单列表', desc: '编号要点' },
                { id: 'contrast', label: '对比卡片', desc: 'vs 对比图' },
                { id: 'magazine', label: '杂志封面', desc: '排版精致' },
                { id: 'portrait', label: '人物特写', desc: '人像 + 大字' },
                { id: 'handdrawn', label: '手绘风格', desc: '轻松可爱' },
              ].map(c => (
                <button
                  key={c.id}
                  onClick={() => setCoverContentForm(c.id)}
                  className={`px-3 py-2 rounded-lg border text-sm transition text-left ${
                    coverContentForm === c.id ? 'border-coral-400 bg-coral-50' : 'border-warm-200 hover:border-warm-300 bg-white'
                  }`}
                >
                  <div className={`font-medium ${coverContentForm === c.id ? 'text-coral-700' : 'text-ink-700'}`}>{c.label}</div>
                  <div className="text-xs text-ink-400 mt-0.5">{c.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">禁词（AI 写笔记时绝对不出现）</label>
            <ArrayInput
              items={forbiddenWords}
              onChange={setForbiddenWords}
              placeholder="例：保证升值、稳赚不赔、最低价"
            />
            <div className="text-xs text-ink-400 mt-1">行业基础禁词 AI 会自动加上，这里只填你额外要禁的</div>
          </div>

          <div>
            <label className="label">常聊的核心话题方向（最多 5 个）</label>
            <ArrayInput
              items={preferredTopicSeeds}
              onChange={setPreferredTopicSeeds}
              placeholder="例：海淀学区"
              max={5}
            />
            <div className="text-xs text-ink-400 mt-1">AI 在自动排日历时会优先围绕这些方向出选题</div>
          </div>

          <button onClick={save} disabled={saving} className="btn-primary">
            {saving ? '保存中…' : '保存偏好'}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">🧠</span>
            <h2 className="font-bold text-ink-700">AI 已经从你这里学到</h2>
          </div>

          {learned && learned.totalAdopted > 0 ? (
            <div className="space-y-4">
              <div className="text-sm text-ink-600">
                累计采纳的笔记：<span className="font-bold text-coral-600">{learned.totalAdopted}</span> 篇
                <span className="text-ink-400 ml-2">· 下次生成时会自动注入近期采纳偏好</span>
              </div>
              {learned.topTopics?.length > 0 && (
                <div>
                  <div className="text-sm text-ink-500 mb-2">你最常用的主题方向：</div>
                  <div className="flex flex-wrap gap-2">
                    {learned.topTopics.map(([topic, count]: any) => (
                      <span key={topic} className="tag-coral">{topic} × {count}</span>
                    ))}
                  </div>
                </div>
              )}
              {learned.topCoverStyles?.length > 0 && (
                <div>
                  <div className="text-sm text-ink-500 mb-2">你偏爱的封面风格：</div>
                  <div className="flex flex-wrap gap-2">
                    {learned.topCoverStyles.map(([style, count]: any) => (
                      <span key={style} className="tag-morandi">{style} × {count}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm text-ink-400 py-4">
              在笔记结果页点击「采纳」后，AI 会记录你的偏好。采纳满 3 篇后，这里会展示学到的方向，并反哺到下一次生成。
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function ArrayInput({ items, onChange, placeholder, max }: { items: string[]; onChange: (arr: string[]) => void; placeholder: string; max?: number }) {
  return (
    <div className="space-y-2">
      {items.map((v, i) => (
        <div key={i} className="flex gap-2">
          <input
            className="input flex-1"
            placeholder={placeholder}
            value={v}
            onChange={e => {
              const next = [...items]
              next[i] = e.target.value
              onChange(next)
            }}
          />
          <button
            type="button"
            onClick={() => onChange(items.filter((_, idx) => idx !== i))}
            className="px-2 text-coral-500 hover:bg-coral-50 rounded"
          >✕</button>
        </div>
      ))}
      {(max === undefined || items.length < max) && (
        <button
          type="button"
          onClick={() => onChange([...items, ''])}
          className="text-sm text-coral-600 hover:underline"
        >+ 添加一条</button>
      )}
    </div>
  )
}

// ── 行业画像模板选择 ─────────────────────────────────────────────────────
interface PersonaTemplate {
  id: string
  industryId: string
  name: string
  description: string
}

function PersonaTemplateModal({
  defaultIndustry,
  onClose,
  onCreated,
}: {
  defaultIndustry: string | null
  onClose: () => void
  onCreated: () => void
}) {
  const [filterIndustry, setFilterIndustry] = useState(defaultIndustry || '')
  const [templates, setTemplates] = useState<PersonaTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    const q = filterIndustry ? `?industry=${filterIndustry}` : ''
    api.get(`/assets/personas/templates${q}`)
      .then(r => setTemplates(r.data.templates || []))
      .catch(() => setTemplates([]))
      .finally(() => setLoading(false))
  }, [filterIndustry])

  const createFromTemplate = async (tpl: PersonaTemplate) => {
    setError('')
    setCreating(tpl.id)
    try {
      await api.post('/assets/personas/from-template', {
        templateId: tpl.id,
        industryId: tpl.industryId,
      })
      onCreated()
    } catch (err: any) {
      setError(err?.response?.data?.message || '创建失败')
    } finally {
      setCreating(null)
    }
  }

  return (
    <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center px-4 py-8">
      <div className="card w-full max-w-2xl max-h-[85vh] flex flex-col">
        <div className="card-body flex flex-col min-h-0">
          <h2 className="text-xl font-bold text-ink-700 mb-1">📋 从行业模板创建</h2>
          <p className="text-sm text-ink-400 mb-4">典型买家画像，创建后可继续编辑</p>

          <div className="flex flex-wrap gap-2 mb-4">
            <button
              type="button"
              onClick={() => setFilterIndustry('')}
              className={`text-xs px-3 py-1.5 rounded-lg border ${!filterIndustry ? 'border-coral-400 bg-coral-50' : 'border-warm-200'}`}
            >全部</button>
            {INDUSTRY_OPTIONS.map(o => (
              <button
                key={o.id}
                type="button"
                onClick={() => setFilterIndustry(o.id)}
                className={`text-xs px-3 py-1.5 rounded-lg border ${filterIndustry === o.id ? 'border-coral-400 bg-coral-50' : 'border-warm-200'}`}
              >{o.label}</button>
            ))}
          </div>

          {error && <div className="text-sm text-coral-600 mb-3">{error}</div>}

          <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
            {loading ? (
              <div className="text-center text-ink-400 py-8">加载模板…</div>
            ) : templates.length === 0 ? (
              <div className="text-center text-ink-400 py-8">该行业暂无模板</div>
            ) : templates.map(tpl => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => createFromTemplate(tpl)}
                disabled={creating === tpl.id}
                className="w-full text-left p-4 rounded-xl border border-warm-200 hover:border-coral-300 hover:bg-coral-50/30 transition"
              >
                <div className="font-medium text-ink-700">{tpl.name}</div>
                <div className="text-xs text-ink-400 mt-1">{tpl.description}</div>
                <div className="text-xs text-morandi-600 mt-1">
                  {INDUSTRY_OPTIONS.find(o => o.id === tpl.industryId)?.label || tpl.industryId}
                </div>
                {creating === tpl.id && <div className="text-xs text-coral-600 mt-2">创建中…</div>}
              </button>
            ))}
          </div>

          <div className="flex justify-end pt-4 mt-4 border-t border-warm-100">
            <button type="button" onClick={onClose} className="btn-secondary">关闭</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── helpers ───────────────────────────────────────────────────────────
function calculateCompleteness(asset: SaasAsset, type: 'product' | 'persona'): number {
  const p = asset.payload || {}
  const L1 = type === 'product' ? PRODUCT_L1 : PERSONA_L1
  const L2 = type === 'product' ? PRODUCT_L2 : PERSONA_L2
  const L2Arrs = type === 'product' ? PRODUCT_L2_ARRAYS : PERSONA_L2_ARRAYS

  let total = L1.length + L2.length + L2Arrs.length + 1
  if (type === 'persona') total += 1 // customerPains
  let filled = 0
  if (asset.industryId) filled++
  L1.forEach(f => { if (p[f.key]) filled++ })
  if (type === 'persona') {
    const pains = Array.isArray(p.customerPains) ? p.customerPains : []
    if (pains.some((x: CustomerPain) => x?.desc?.trim()) || p.corePainPoint) filled++
  }
  L2.forEach(f => { if (p[f.key]) filled++ })
  L2Arrs.forEach(f => { if (Array.isArray(p[f.key]) && p[f.key].length > 0) filled++ })
  return Math.round((filled / total) * 100)
}

function countFilledL2(payload: any, L2: readonly any[], L2Arrays: readonly any[]): number {
  let n = 0
  L2.forEach(f => { if (payload[f.key]) n++ })
  L2Arrays.forEach(f => { if (Array.isArray(payload[f.key]) && payload[f.key].length > 0) n++ })
  return n
}

function summarizePayload(payload: any, type: 'product' | 'persona'): string[] {
  const lines: string[] = []
  if (type === 'product') {
    if (payload.coreSelling) lines.push(`💡 ${payload.coreSelling}`)
    if (payload.targetUser) lines.push(`👥 ${payload.targetUser}`)
    if (payload.priceRange) lines.push(`💰 ${payload.priceRange}`)
  } else {
    const pains = Array.isArray(payload.customerPains) ? payload.customerPains : []
    const top = pains.find((p: CustomerPain) => p?.desc?.trim())
    if (top) lines.push(`😩 ${top.title ? `${top.title}：` : ''}${top.desc}`)
    else if (payload.corePainPoint) lines.push(`😩 ${payload.corePainPoint}`)
    if (payload.primaryMotivation) lines.push(`🎯 ${payload.primaryMotivation}`)
    if (payload.primaryBarrier) lines.push(`🚧 ${payload.primaryBarrier}`)
    else if (payload.ageRange || payload.role) lines.push(`👤 ${payload.ageRange || ''} ${payload.role || ''}`)
    if (payload.decisionScenario) lines.push(`🎬 ${payload.decisionScenario}`)
  }
  return lines.slice(0, 3)
}
