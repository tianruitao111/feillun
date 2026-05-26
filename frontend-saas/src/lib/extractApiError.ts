import type { AxiosError } from 'axios'

type ApiErrorBody = { message?: string; code?: string; success?: boolean }

/** 从 axios / 业务错误里提取用户可读的中文原因 */
export function extractApiError(err: unknown, fallback = '操作失败'): string {
  if (!err) return fallback

  const ax = err as AxiosError<ApiErrorBody>
  const bodyMsg = ax.response?.data?.message
  if (typeof bodyMsg === 'string' && bodyMsg.trim()) return bodyMsg.trim()

  const code = ax.code || ''
  const rawMsg = ax.message || (err instanceof Error ? err.message : String(err))

  if (code === 'ECONNABORTED' || /timeout/i.test(rawMsg)) {
    return '生成耗时超过前端等待上限（通常需 1～3 分钟）。若积分已扣，请到「洞察 → 我的笔记」查看是否已生成；没有则请重试。'
  }
  if (code === 'ERR_NETWORK' || /network error/i.test(rawMsg)) {
    return '网络连接失败，请检查网络后重试'
  }

  const status = ax.response?.status
  if (status === 402) return bodyMsg || '积分不足，请前往「充值套餐」获取更多积分'
  if (status === 401) return bodyMsg || '登录已失效，请重新登录'
  if (status === 403) return bodyMsg || '没有权限执行此操作'
  if (status === 429) return bodyMsg || '请求过于频繁，请稍后再试'
  if (status === 500) return bodyMsg || '服务器处理失败，请稍后重试或联系客服'

  if (err instanceof Error && /[\u4e00-\u9fa5]/.test(err.message)) {
    return err.message
  }

  if (rawMsg && rawMsg.length > 0 && rawMsg.length < 100) {
    return `${fallback}（${rawMsg}）`
  }

  return fallback
}
