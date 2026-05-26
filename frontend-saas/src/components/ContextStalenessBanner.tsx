import { Link } from 'react-router-dom'
import { useContextStaleness } from '@/hooks/useContextStaleness'

type Props = {
  compact?: boolean
  className?: string
}

/** R2-1 · 产品/洞察/画像新鲜度黄标 */
export default function ContextStalenessBanner({ compact = false, className = '' }: Props) {
  const { warnings, loading } = useContextStaleness()
  const visible = warnings.filter(w => w.level === 'warn')

  if (loading || visible.length === 0) return null

  if (compact) {
    return (
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        {visible.map(w => (
          <span
            key={w.code}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-amber-50 border border-amber-200 text-amber-800"
            title={w.message}
          >
            ⚠ {w.code === 'persona_product_mismatch' ? '画像产品不一致' : w.code === 'insight_stale' ? '洞察可能过时' : '画像可能过时'}
          </span>
        ))}
        <Link to="/app/assets" className="text-xs text-amber-700 hover:underline shrink-0">
          去更新 →
        </Link>
      </div>
    )
  }

  return (
    <div className={`rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 space-y-2 ${className}`}>
      <div className="text-sm font-medium text-amber-900">上下文可能需要更新</div>
      <ul className="text-xs text-amber-800 space-y-1 list-disc pl-4">
        {visible.map(w => (
          <li key={w.code}>{w.message}</li>
        ))}
      </ul>
      <Link to="/app/assets" className="inline-block text-xs text-amber-800 font-medium hover:underline">
        打开资产中心重跑研究向导 →
      </Link>
    </div>
  )
}
