import { extractApiError } from '@/lib/extractApiError'
import type { useSimulatedGenerationProgress } from '@/components/GenerationProgress'

type ProgressCtrl = ReturnType<typeof useSimulatedGenerationProgress>

/** 包装一次生成请求：启动进度 → 请求 → 成功/失败收尾 */
export async function runWithGenerationProgress<T extends { success?: boolean; message?: string; note?: { noteId?: string | number } }>(
  progress: ProgressCtrl,
  request: () => Promise<T>,
): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  progress.start()
  try {
    const data = await request()
    if (data?.success !== false && data?.note?.noteId != null) {
      progress.finish()
      return { ok: true, data }
    }
    const message = data?.message || '生成失败，请重试'
    progress.fail(message)
    return { ok: false, message }
  } catch (err: unknown) {
    const message = extractApiError(err, '生成失败')
    progress.fail(message)
    return { ok: false, message }
  }
}

/** 选题库等不返回 noteId 的生成任务 */
export async function runWithGenerationProgressSimple<T extends { success?: boolean; message?: string }>(
  progress: ProgressCtrl,
  request: () => Promise<T>,
  isSuccess: (data: T) => boolean,
): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  progress.start()
  try {
    const data = await request()
    if (isSuccess(data)) {
      progress.finish()
      return { ok: true, data }
    }
    const message = data?.message || '生成失败，请重试'
    progress.fail(message)
    return { ok: false, message }
  } catch (err: unknown) {
    const message = extractApiError(err, '生成失败')
    progress.fail(message)
    return { ok: false, message }
  }
}
