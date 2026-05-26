import type { SaasUser } from '@/lib/types'

export interface TierCapabilities {
  tier: string
  tierLabel: string
  modes: string[]
  batch: boolean
  canExpress: boolean
  canGuided: boolean
  canScheduledGenerate: boolean
  canByRef: boolean
  canPublish: boolean
  canCompetitor: boolean
  competitorLimit: number
  accountLimit: number
  productLimit: number
  personaLimit: number
  monthlyCredits: number
}

const FALLBACK: TierCapabilities = {
  tier: 'free',
  tierLabel: '免费版',
  modes: ['express'],
  batch: true,
  canExpress: true,
  canGuided: false,
  canScheduledGenerate: false,
  canByRef: false,
  canPublish: false,
  canCompetitor: false,
  competitorLimit: 0,
  accountLimit: 0,
  productLimit: 1,
  personaLimit: 1,
  monthlyCredits: 3,
}

export function getCapabilities(user: SaasUser | null | undefined): TierCapabilities {
  const c = (user as SaasUser & { capabilities?: TierCapabilities })?.capabilities
  return c || FALLBACK
}

export function requiredTierLabel(feature: 'guided' | 'scheduled' | 'by_ref' | 'competitor' | 'publish'): string {
  const map: Record<string, string> = {
    guided: '基础版',
    scheduled: '专业版',
    by_ref: '专业版',
    competitor: '基础版',
    publish: '基础版',
  }
  return map[feature] || '更高套餐'
}
