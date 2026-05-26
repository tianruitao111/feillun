import { useState } from 'react'
import { Link } from 'react-router-dom'
import { INDUSTRY_OPTIONS, industryLabel } from '@/lib/constants'
import { useWorkContextStore } from '@/store/workContext'
import ContextStalenessBanner from '@/components/ContextStalenessBanner'

/** 全站顶栏：当前行业 + 产品 + 客户画像（一次设定，全功能继承） */
export default function WorkContextBar() {
  const {
    industry, productAssetId, personaAssetId,
    productName, personaName,
    products, personas,
    hydrated, saving,
    applyContext,
  } = useWorkContextStore()

  const [open, setOpen] = useState(false)
  const [draftIndustry, setDraftIndustry] = useState<string>('')
  const [draftProductId, setDraftProductId] = useState<number | null>(null)
  const [draftPersonaId, setDraftPersonaId] = useState<number | null>(null)

  const openEditor = () => {
    setDraftIndustry(industry || '')
    setDraftProductId(productAssetId)
    setDraftPersonaId(personaAssetId)
    setOpen(true)
  }

  const pickIndustry = (id: string) => {
    setDraftIndustry(id)
    const industryProducts = products.filter(p => !p.industryId || p.industryId === id)
    const industryPersonas = personas.filter(p => !p.industryId || p.industryId === id)
    const validProduct = industryProducts.some(p => p.id === draftProductId)
    const validPersona = industryPersonas.some(p => p.id === draftPersonaId)
    if (!validProduct) setDraftProductId(null)
    if (!validPersona) setDraftPersonaId(null)
  }

  const draftProducts = draftIndustry
    ? products.filter(p => !p.industryId || p.industryId === draftIndustry)
    : products
  const draftPersonas = draftIndustry
    ? personas.filter(p => !p.industryId || p.industryId === draftIndustry)
    : personas

  const save = async () => {
    await applyContext({
      industry: draftIndustry || null,
      productAssetId: draftProductId,
      personaAssetId: draftPersonaId,
    })
    setOpen(false)
  }

  if (!hydrated) return null

  const incomplete = !industry || !productAssetId || !personaAssetId

  return (
    <>
      <div className={`px-6 py-2.5 border-b flex items-center gap-3 text-sm ${
        incomplete ? 'bg-coral-50/80 border-coral-100' : 'bg-white border-warm-100'
      }`}>
        <span className="text-xs font-medium text-ink-400 shrink-0">当前上下文</span>
        <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-warm-50 border border-warm-100 text-ink-700">
            {INDUSTRY_OPTIONS.find(o => o.id === industry)?.emoji || '🏷️'}
            <span className="font-medium">{industryLabel(industry)}</span>
          </span>
          {productName ? (
            <span className="px-2.5 py-1 rounded-lg bg-morandi-50 border border-morandi-100 text-morandi-800 text-xs">
              产品 · {productName}
            </span>
          ) : (
            <span className="text-xs text-coral-600">未选产品</span>
          )}
          {personaName ? (
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-100 text-blue-800 text-xs">
              客户 · {personaName}
            </span>
          ) : (
            <span className="text-xs text-coral-600">未选客户</span>
          )}
        </div>
        <button
          type="button"
          onClick={openEditor}
          disabled={saving}
          className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-warm-200 text-ink-600 hover:border-coral-300 hover:text-coral-700 transition"
        >
          {saving ? '保存中…' : '切换上下文'}
        </button>
        {incomplete && (
          <Link to="/app/assets" className="shrink-0 text-xs text-coral-600 hover:underline">
            去完善资产 →
          </Link>
        )}
        {!incomplete && <ContextStalenessBanner compact className="shrink-0" />}
      </div>

      {open && (
        <div className="fixed inset-0 bg-ink-700/40 z-[60] grid place-items-center p-4">
          <div className="bg-white rounded-2xl shadow-warmer w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-warm-100 px-6 py-4">
              <h2 className="text-lg font-bold text-ink-700">设定全局工作上下文</h2>
              <p className="text-xs text-ink-400 mt-1">
                在这里选一次，极速 / 手动配置 / 日历 / 行业洞察 / 竞品监控 都会自动带上
              </p>
            </div>
            <div className="px-6 py-5 space-y-5">
              <div>
                <label className="label">行业</label>
                <div className="grid grid-cols-2 gap-2">
                  {INDUSTRY_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => pickIndustry(opt.id)}
                      className={`p-2.5 rounded-xl border text-left text-sm transition ${
                        draftIndustry === opt.id
                          ? 'border-coral-400 bg-coral-50 text-coral-800'
                          : 'border-warm-200 hover:border-warm-300'
                      }`}
                    >
                      {opt.emoji} {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">产品 / 服务</label>
                {products.length === 0 ? (
                  <p className="text-xs text-ink-400">还没有产品档案，<Link to="/app/assets" className="text-coral-600">去资产中心创建</Link></p>
                ) : draftProducts.length === 0 ? (
                  <p className="text-xs text-coral-600">当前行业下还没有产品档案，<Link to="/app/assets" className="text-coral-600">去创建</Link></p>
                ) : (
                  <select
                    className="input"
                    value={draftProductId || ''}
                    onChange={e => setDraftProductId(Number(e.target.value) || null)}
                  >
                    <option value="">不关联产品</option>
                    {draftProducts.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="label">目标客户画像</label>
                {personas.length === 0 ? (
                  <p className="text-xs text-ink-400">还没有客户画像，<Link to="/app/assets" className="text-coral-600">去资产中心创建</Link></p>
                ) : draftPersonas.length === 0 ? (
                  <p className="text-xs text-coral-600">当前行业下还没有客户画像，<Link to="/app/assets" className="text-coral-600">去创建</Link></p>
                ) : (
                  <select
                    className="input"
                    value={draftPersonaId || ''}
                    onChange={e => setDraftPersonaId(Number(e.target.value) || null)}
                  >
                    <option value="">不关联画像</option>
                    {draftPersonas.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>
            <div className="sticky bottom-0 bg-white border-t border-warm-100 px-6 py-4 flex gap-2 justify-end">
              <button type="button" onClick={() => setOpen(false)} className="btn-secondary">取消</button>
              <button type="button" onClick={save} disabled={!draftIndustry || saving} className="btn-primary">
                {saving ? '保存中…' : '保存并应用到全站'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
