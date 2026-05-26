import axios, { AxiosError } from 'axios'

// SaaS 商业版独立 axios 实例
// 跟内部 frontend/ 的 axios 完全隔离：不同 token storage、不同基址、不同拦截器
const SAAS_TOKEN_KEY = 'saas_token'

/** 普通接口 60s；AI 生成链路 1 次常需 90～180s */
/** 全页配图（outline + 逐页 imageService）可能超过 4 分钟 */
export const GENERATE_TIMEOUT_MS = 600_000

export const api = axios.create({
  baseURL: '/api/saas',
  timeout: 60_000,
})

/** 长耗时 AI 生成请求（express / guided / scheduled / by-ref / 选题库批量生成等） */
export const generateRequestConfig = { timeout: GENERATE_TIMEOUT_MS }

api.interceptors.request.use(config => {
  const token = localStorage.getItem(SAAS_TOKEN_KEY)
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  res => res,
  (error: AxiosError) => {
    const status = error.response?.status
    if (status === 401) {
      // 清 token 并跳登录
      localStorage.removeItem(SAAS_TOKEN_KEY)
      if (!window.location.pathname.startsWith('/login') &&
          !window.location.pathname.startsWith('/register') &&
          !window.location.pathname.startsWith('/')) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export function setSaasToken(token: string) {
  localStorage.setItem(SAAS_TOKEN_KEY, token)
}

export function getSaasToken() {
  return localStorage.getItem(SAAS_TOKEN_KEY)
}

export function clearSaasToken() {
  localStorage.removeItem(SAAS_TOKEN_KEY)
}

export default api
