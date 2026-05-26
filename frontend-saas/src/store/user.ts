import { create } from 'zustand'
import api, { setSaasToken, clearSaasToken } from '@/lib/api'
import type { SaasUser } from '@/lib/types'

interface UserState {
  user: SaasUser | null
  loading: boolean
  loadMe: () => Promise<SaasUser | null>
  login: (identifier: string, password: string) => Promise<void>
  register: (form: { email?: string; phone?: string; password: string; nickname?: string }) => Promise<void>
  logout: () => void
  patchSettings: (patch: Record<string, any>) => Promise<void>
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  loading: false,

  loadMe: async () => {
    set({ loading: true })
    try {
      const { data } = await api.get('/auth/me')
      if (data?.success) {
        set({ user: data.user, loading: false })
        return data.user
      }
    } catch {
      // ignore
    }
    set({ user: null, loading: false })
    return null
  },

  login: async (identifier, password) => {
    const { data } = await api.post('/auth/login', { identifier, password })
    if (!data?.success) throw new Error(data?.message || '登录失败')
    setSaasToken(data.token)
    set({ user: data.user })
  },

  register: async form => {
    const { data } = await api.post('/auth/register', form)
    if (!data?.success) throw new Error(data?.message || '注册失败')
    setSaasToken(data.token)
    set({ user: data.user })
  },

  logout: () => {
    clearSaasToken()
    set({ user: null })
  },

  patchSettings: async patch => {
    const current = get().user
    if (!current) return
    const { data } = await api.put('/auth/profile', {
      settings: { ...current.settings, ...patch },
    })
    if (data?.success) set({ user: data.user })
  },
}))
