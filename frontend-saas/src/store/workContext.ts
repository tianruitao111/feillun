/**
 * 全局工作上下文（v6.8）
 *
 * 用户在 Dashboard 顶栏一次选定：行业 + 产品 + 客户画像
 * 全站四模式 / 日历 / 行业洞察 / 竞品监控 均继承，不再各页重复选。
 *
 * 持久化：saas_users.settings.industry / activeProductId / activePersonaId
 */
import { create } from 'zustand'
import api from '@/lib/api'
import type { SaasAsset } from '@/lib/types'
import { industryLabel } from '@/lib/constants'

export interface WorkContextState {
  industry: string | null
  productAssetId: number | null
  personaAssetId: number | null
  productName: string | null
  personaName: string | null
  products: SaasAsset[]
  personas: SaasAsset[]
  hydrated: boolean
  saving: boolean

  hydrate: () => Promise<void>
  setIndustry: (industry: string | null) => Promise<void>
  setProduct: (id: number | null) => Promise<void>
  setPersona: (id: number | null) => Promise<void>
  /** 一次性更新三项（Dashboard 弹窗用） */
  applyContext: (patch: {
    industry?: string | null
    productAssetId?: number | null
    personaAssetId?: number | null
  }) => Promise<void>
}

async function persistSettings(patch: Record<string, unknown>) {
  await api.put('/assets/style-preference', patch)
}

/** 当前行业下可用的资产（无 industryId 的视为通用，各业可用） */
function filterAssetsByIndustry(assets: SaasAsset[], industry: string | null): SaasAsset[] {
  if (!industry) return assets
  return assets.filter(a => !a.industryId || a.industryId === industry)
}

function isAssetValidForIndustry(asset: SaasAsset | undefined, industry: string | null): boolean {
  if (!asset) return false
  if (!industry) return true
  if (!asset.industryId) return true
  return asset.industryId === industry
}

function validateAssetIdForIndustry(
  assets: SaasAsset[],
  industry: string | null,
  assetId: number | null,
): number | null {
  if (!assetId) return null
  const asset = assets.find(a => a.id === assetId)
  return isAssetValidForIndustry(asset, industry) ? assetId : null
}

function pickDefaultProduct(products: SaasAsset[], industry: string | null): SaasAsset | null {
  if (!products.length) return null
  if (industry) {
    return products.find(p => p.industryId === industry) ?? null
  }
  return products[0]
}

function pickDefaultPersona(personas: SaasAsset[], industry: string | null): SaasAsset | null {
  if (!personas.length) return null
  if (industry) {
    return personas.find(p => p.industryId === industry) ?? null
  }
  return personas[0]
}

/** 切换行业后：不属于新行业的资产清空，不保留旧行业产品/画像 */
function reconcileContextForIndustry(
  products: SaasAsset[],
  personas: SaasAsset[],
  industry: string | null,
  productAssetId: number | null,
  personaAssetId: number | null,
) {
  return {
    productAssetId: validateAssetIdForIndustry(products, industry, productAssetId),
    personaAssetId: validateAssetIdForIndustry(personas, industry, personaAssetId),
  }
}

function resolveNames(
  products: SaasAsset[],
  personas: SaasAsset[],
  productAssetId: number | null,
  personaAssetId: number | null,
) {
  return {
    productName: products.find(p => p.id === productAssetId)?.name || null,
    personaName: personas.find(p => p.id === personaAssetId)?.name || null,
  }
}

export const useWorkContextStore = create<WorkContextState>((set, get) => ({
  industry: null,
  productAssetId: null,
  personaAssetId: null,
  productName: null,
  personaName: null,
  products: [],
  personas: [],
  hydrated: false,
  saving: false,

  hydrate: async () => {
    try {
      const [prefRes, prodRes, personaRes] = await Promise.all([
        api.get('/assets/style-preference'),
        api.get('/assets/products'),
        api.get('/assets/personas'),
      ])
      const settings = prefRes.data?.settings || prefRes.data?.preference || {}
      const products: SaasAsset[] = prodRes.data?.products || []
      const personas: SaasAsset[] = personaRes.data?.personas || []

      let industry: string | null = settings.industry || null
      let productAssetId: number | null = settings.activeProductId ?? settings.active_product_id ?? null
      let personaAssetId: number | null = settings.activePersonaId ?? settings.active_persona_id ?? null

      // 校验 id 仍有效，且与当前行业一致
      if (productAssetId && !products.some(p => p.id === productAssetId)) productAssetId = null
      if (personaAssetId && !personas.some(p => p.id === personaAssetId)) personaAssetId = null
      if (industry) {
        ({ productAssetId, personaAssetId } = reconcileContextForIndustry(
          products, personas, industry, productAssetId, personaAssetId,
        ))
      }

      // 无显式默认时：按行业自动选第一个（仅当该行业确有资产）
      if (!productAssetId && industry) {
        productAssetId = pickDefaultProduct(filterAssetsByIndustry(products, industry), industry)?.id ?? null
      } else if (!productAssetId && products.length) {
        productAssetId = products[0]?.id ?? null
      }
      if (!personaAssetId && industry) {
        personaAssetId = pickDefaultPersona(filterAssetsByIndustry(personas, industry), industry)?.id ?? null
      } else if (!personaAssetId && personas.length) {
        personaAssetId = personas[0]?.id ?? null
      }

      const names = resolveNames(products, personas, productAssetId, personaAssetId)
      set({
        industry,
        productAssetId,
        personaAssetId,
        products,
        personas,
        ...names,
        hydrated: true,
      })

      // 若自动补了默认 id，静默写回 settings（下次不用再猜）
      const needPersist =
        (productAssetId && productAssetId !== (settings.activeProductId ?? settings.active_product_id)) ||
        (personaAssetId && personaAssetId !== (settings.activePersonaId ?? settings.active_persona_id))
      if (needPersist) {
        persistSettings({
          activeProductId: productAssetId,
          activePersonaId: personaAssetId,
        }).catch(() => {})
      }
    } catch {
      set({ hydrated: true })
    }
  },

  setIndustry: async (industry) => {
    set({ saving: true })
    try {
      const { products, personas, productAssetId: prevProductId, personaAssetId: prevPersonaId } = get()
      const { productAssetId, personaAssetId } = reconcileContextForIndustry(
        products, personas, industry, prevProductId, prevPersonaId,
      )

      await persistSettings({ industry, activeProductId: productAssetId, activePersonaId: personaAssetId })
      const names = resolveNames(products, personas, productAssetId, personaAssetId)
      set({ industry, productAssetId, personaAssetId, ...names, saving: false })
    } catch {
      set({ saving: false })
    }
  },

  setProduct: async (id) => {
    set({ saving: true })
    try {
      const { products, personas, industry, personaAssetId } = get()
      await persistSettings({ activeProductId: id })
      const names = resolveNames(products, personas, id, personaAssetId)
      set({ productAssetId: id, ...names, saving: false })
    } catch {
      set({ saving: false })
    }
  },

  setPersona: async (id) => {
    set({ saving: true })
    try {
      const { products, personas, productAssetId } = get()
      await persistSettings({ activePersonaId: id })
      const names = resolveNames(products, personas, productAssetId, id)
      set({ personaAssetId: id, ...names, saving: false })
    } catch {
      set({ saving: false })
    }
  },

  applyContext: async (patch) => {
    set({ saving: true })
    try {
      const state = get()
      const industry = patch.industry !== undefined ? patch.industry : state.industry
      let productAssetId = patch.productAssetId !== undefined ? patch.productAssetId : state.productAssetId
      let personaAssetId = patch.personaAssetId !== undefined ? patch.personaAssetId : state.personaAssetId

      // 行业变更时：清掉不属于新行业的产品/画像（避免仍显示出租运营等产品）
      if (patch.industry !== undefined && industry !== state.industry) {
        ;({ productAssetId, personaAssetId } = reconcileContextForIndustry(
          state.products, state.personas, industry, productAssetId, personaAssetId,
        ))
      } else if (industry) {
        productAssetId = validateAssetIdForIndustry(state.products, industry, productAssetId)
        personaAssetId = validateAssetIdForIndustry(state.personas, industry, personaAssetId)
      }

      const body: Record<string, unknown> = {
        industry,
        activeProductId: productAssetId,
        activePersonaId: personaAssetId,
      }

      await persistSettings(body)
      const names = resolveNames(state.products, state.personas, productAssetId, personaAssetId)
      set({
        industry,
        productAssetId,
        personaAssetId,
        ...names,
        saving: false,
      })
    } catch {
      set({ saving: false })
    }
  },
}))

/** 顶栏展示用摘要 */
export function workContextSummary(ctx: Pick<WorkContextState, 'industry' | 'productName' | 'personaName'>): string {
  const parts = [industryLabel(ctx.industry)]
  if (ctx.productName) parts.push(`产品：${ctx.productName}`)
  if (ctx.personaName) parts.push(`客户：${ctx.personaName}`)
  return parts.join(' · ')
}
