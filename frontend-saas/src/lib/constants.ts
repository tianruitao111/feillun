/** SaaS 8 大行业 — 全站唯一数据源，禁止各页面各自维护一份 */
export const INDUSTRY_OPTIONS = [
  { id: 'real_estate', label: '房产置业', emoji: '🏘️' },
  { id: 'rental', label: '出租运营', emoji: '🏢' },
  { id: 'beauty', label: '美妆护肤', emoji: '💄' },
  { id: 'parenting', label: '亲子育儿', emoji: '👶' },
  { id: 'food', label: '美食餐饮', emoji: '🍜' },
  { id: 'fitness', label: '健身瘦身', emoji: '💪' },
  { id: 'education', label: '教育培训', emoji: '📚' },
  { id: 'lifestyle', label: '生活方式', emoji: '🌱' },
] as const

export type SaasIndustryId = typeof INDUSTRY_OPTIONS[number]['id']

export function industryLabel(id: string | null | undefined): string {
  if (!id) return '未设置行业'
  return INDUSTRY_OPTIONS.find(o => o.id === id)?.label || id
}

/** 行业洞察 API 与全局行业 id 的映射（lifestyle 无专属洞察） */
export function toInsightIndustryId(saasIndustryId: string | null | undefined): string | null {
  if (!saasIndustryId) return null
  const map: Record<string, string | null> = {
    real_estate: 'real_estate',
    rental: 'rental',
    beauty: 'beauty',
    parenting: 'maternal',
    food: 'food',
    fitness: 'wellness',
    education: 'education',
    lifestyle: null,
  }
  return map[saasIndustryId] ?? null
}

export function hasSaasIndustryInsight(saasIndustryId: string | null | undefined): boolean {
  return !!toInsightIndustryId(saasIndustryId)
}
