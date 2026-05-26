import { useNavigate } from 'react-router-dom'
import { requiredTierLabel } from '@/lib/tierCapabilities'

interface TierGateModalProps {
  open: boolean
  feature: 'guided' | 'scheduled' | 'by_ref' | 'competitor' | 'publish'
  onClose: () => void
}

export default function TierGateModal({ open, feature, onClose }: TierGateModalProps) {
  const navigate = useNavigate()
  if (!open) return null

  const labels: Record<string, string> = {
    guided: '指引模式',
    scheduled: '排期一键生成',
    by_ref: '仿写模式',
    competitor: '竞品监控',
    publish: '自动发布',
  }

  return (
    <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center p-4" onClick={onClose}>
      <div className="card w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="card-body space-y-4">
          <h2 className="text-lg font-bold text-ink-700">需要 {requiredTierLabel(feature)}</h2>
          <p className="text-sm text-ink-600">
            「{labels[feature] || feature}」需要升级到 <strong>{requiredTierLabel(feature)}</strong> 或更高套餐。
          </p>
          <p className="text-xs text-ink-400">
            支付功能内测中，如需升级请联系客服或在「套餐与积分」页查看权益对比。
          </p>
          <div className="flex gap-2 justify-end pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">知道了</button>
            <button type="button" onClick={() => { onClose(); navigate('/app/subscribe') }} className="btn-primary">
              查看套餐 →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
