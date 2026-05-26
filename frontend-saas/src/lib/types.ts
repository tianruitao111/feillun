// 与后端 /api/saas/* 接口契约保持一致的 TS 类型

export interface SaasUser {
  id: number
  email: string | null
  phone: string | null
  nickname: string
  avatarUrl?: string | null
  subscriptionTier: 'free' | 'basic' | 'pro' | 'flagship'
  subscriptionExpiresAt: string | null
  originalTier?: 'free' | 'basic' | 'pro' | 'flagship'
  subscriptionExpired?: boolean
  currentCredits: number
  totalCreditsUsed: number
  settings: Record<string, any>
  workerToken: string
  status: string
  lastLoginAt: string | null
  createdAt: string
  capabilities?: {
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
}

export interface Tier {
  key: string
  label: string
  monthlyCredits: number
  productLimit: number
  personaLimit: number
  accountLimit: number
  modes: string[]
  priceCents: number
}

export interface SaasAsset {
  id: number
  type: 'product' | 'persona'
  name: string
  industryId: string | null
  payload: Record<string, any>
  status: string
  useCount: number
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface StylePreference {
  industry: string | null
  tonePreference: string
  coverStylePreference: string
  onboardingCompleted: boolean
  activeProductId?: number | null
  activePersonaId?: number | null
}

export interface SaasNotePage {
  pageNo?: number
  index?: number
  type?: string
  title: string
  content: string
  renderText?: string
  visualSubject?: string | null
  imageUrl?: string | null
  imagePrompt?: string
  coverPending?: boolean
  coverComponents?: any
}

export interface SaasGenerationMeta {
  formula?: {
    id: string
    displayName: string
    shortDesc: string
    industries?: string[]
    audience?: string | null
  } | null
  subTheme?: {
    id: string
    displayName: string
  } | null
  coverStyle?: {
    id: string
    mainStyle: string
    subId: string | null
    displayName: string
  } | null
  industry?: string | null
  schemaVersion?: string
  imagesSkipped?: boolean
  imagesSkippedReason?: string
  adoptedLearningApplied?: boolean
}

export interface SaasNote {
  id: number
  title: string
  content: string
  topics: string
  coverUrl: string | null
  imageUrls: string[]
  pages: SaasNotePage[]
  industryId: string | null
  generationMode: string
  status: 'draft' | 'adopted' | 'published' | 'deleted'
  publishedTaskId: number | null
  createdAt: string
  updatedAt: string
  generationMeta?: SaasGenerationMeta | null
}

export interface CalendarPlanItem {
  topic: string
  subTheme?: string
  subThemeLabel?: string
  weekday?: string
  weekdayLabel?: string
  weekdayTemplate?: string
  topicBankId?: number | null
  keyPoints?: string[]
  productAssetId?: number | null
  personaAssetId?: number | null
  pageCount?: number
  scheduledTime?: string
  status: 'planned' | 'generated' | 'published'
  noteId?: number | null
  source?: string
  competitorNoteId?: string | null
  competitorTitle?: string | null
}

export interface CalendarPlan {
  date: string
  items: CalendarPlanItem[]
  industryId?: string | null
  status: string
  updatedAt?: string
}

export interface SaasXhsAccount {
  id: number
  nickname: string
  xhs_user_id: string | null
  ads_env_id: string
  status: string
  last_published_at: string | null
  created_at: string
}

export interface SaasPublishTask {
  id: number
  batch_id: string | null
  account_name: string
  title: string
  status: 'pending' | 'dispatching' | 'success' | 'failed' | 'cancelled'
  note_url: string | null
  error_message: string | null
  image_urls: string[]
  scheduled_at: string | null
  created_at: string
  started_at: string | null
  completed_at: string | null
}

export interface WorkerStatus {
  online: boolean
  lastHeartbeat?: number
  adsPowerOk?: boolean
  fingerprintOk?: boolean
  workerVersion?: string | null
}

export interface FlywheelStats {
  dnaCompleteness: number
  productCount: number
  personaCount: number
  notes: { draft: number; adopted: number; published: number }
  publish: { success: number; pending: number; failed: number }
}
