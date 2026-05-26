import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '@/lib/api'
import { useUserStore } from '@/store/user'

const TIER_FEATURES: Record<string, string[]> = {
  free: ['3 篇/月免费体验', '极速模式', '1 个产品档案', '1 个画像', '不能发布'],
  basic: ['30 篇/月', '极速 + 指引模式', '1 产品 + 1 画像', '1 个发布账号', '内容日历'],
  pro: ['100 篇/月', '4 种模式全开', '5 产品 + 5 画像', '1 个发布账号', '排期 + 矩阵发布'],
  flagship: ['500 篇/月', '4 种模式全开', '999 产品 + 999 画像', '5 个发布账号', '优先 GPU + 客服'],
}

const PERIODS = [
  { id: 'monthly', label: '月付', multiplier: 1, discount: '原价' },
  { id: 'quarterly', label: '季付', multiplier: 2.7, discount: '9 折' },
  { id: 'yearly', label: '年付', multiplier: 9.6, discount: '8 折' },
]

export default function Subscribe() {
  const user = useUserStore(s => s.user)
  const loadMe = useUserStore(s => s.loadMe)
  const [tiers, setTiers] = useState<any[]>([])
  const [period, setPeriod] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly')
  const [orderTier, setOrderTier] = useState<string | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<'wxpay' | 'alipay'>('wxpay')

  useEffect(() => {
    api.get('/auth/tiers').then(r => setTiers(r.data.tiers || []))
  }, [])

  const tierLabel: Record<string, string> = { free: '免费版', basic: '基础版', pro: '专业版', flagship: '旗舰版' }

  return (
    <div className="p-8 max-w-6xl">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-ink-700">💎 升级套餐</h1>
        <p className="text-ink-400 mt-2">当前套餐：<strong>{tierLabel[user?.subscriptionTier || 'free']}</strong> · 当前积分 {user?.currentCredits ?? 0}</p>
        <p className="text-xs text-amber-700 mt-2 bg-amber-50 inline-block px-3 py-1 rounded-lg">内测期间在线支付暂未开放，升级请联系客服</p>
      </header>

      <div className="flex justify-center gap-2 mb-8 p-1 bg-warm-100 rounded-xl w-fit mx-auto">
        {PERIODS.map(p => (
          <button
            key={p.id}
            onClick={() => setPeriod(p.id as any)}
            className={`px-6 py-2 rounded-lg text-sm font-medium transition ${
              period === p.id ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'
            }`}
          >
            {p.label}
            {p.id !== 'monthly' && <span className="ml-2 text-coral-600 text-xs">{p.discount}</span>}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {tiers.map(t => {
          const multiplier = PERIODS.find(p => p.id === period)?.multiplier || 1
          const priceCents = Math.round(t.priceCents * multiplier)
          const yuan = (priceCents / 100).toFixed(0)
          const isCurrent = t.key === user?.subscriptionTier
          const isRec = t.key === 'pro'
          return (
            <div key={t.key} className={`card relative ${isRec ? 'ring-2 ring-coral-400' : ''}`}>
              {isRec && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-coral-gradient text-white text-xs">
                  🔥 推荐
                </div>
              )}
              <div className="card-body">
                <div className="text-center pb-4 border-b border-warm-100">
                  <div className="font-bold text-ink-700 text-lg mb-1">{tierLabel[t.key]}</div>
                  <div className="flex items-baseline justify-center gap-1">
                    {t.priceCents === 0 ? (
                      <span className="text-3xl font-bold">免费</span>
                    ) : (
                      <>
                        <span className="text-3xl font-bold text-coral-600">¥{yuan}</span>
                        <span className="text-sm text-ink-400">/ {period === 'monthly' ? '月' : period === 'quarterly' ? '季' : '年'}</span>
                      </>
                    )}
                  </div>
                </div>
                <ul className="text-sm text-ink-600 space-y-2 my-5">
                  {TIER_FEATURES[t.key]?.map(f => (
                    <li key={f} className="flex gap-2"><span className="text-coral-500">✓</span>{f}</li>
                  ))}
                </ul>
                {isCurrent ? (
                  <button disabled className="btn-secondary w-full opacity-60">当前套餐</button>
                ) : t.priceCents === 0 ? (
                  <button disabled className="btn-secondary w-full opacity-60">免费版</button>
                ) : (
                  <button onClick={() => setOrderTier(t.key)} className={isRec ? 'btn-primary w-full' : 'btn-secondary w-full'}>立即升级</button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-10 p-5 rounded-2xl bg-warm-50 border border-warm-200 text-sm text-ink-500">
        <h3 className="font-bold text-ink-700 mb-2">📌 说明</h3>
        <ul className="space-y-1 text-xs">
          <li>· 升级后积分立即到账，按月续费日期重置</li>
          <li>· 7 天内未使用可申请全额退款</li>
          <li>· 套餐降级在下一周期生效</li>
          <li>· 企业版（多账号、定制功能）请联系客服微信 feilun_help</li>
        </ul>
      </div>

      {orderTier && (
        <OrderDialog
          tier={orderTier}
          period={period}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          onClose={() => { setOrderTier(null); loadMe() }}
        />
      )}
    </div>
  )
}

function OrderDialog({ tier, period, paymentMethod, onPaymentMethodChange, onClose }: any) {
  const navigate = useNavigate()
  const [order, setOrder] = useState<any>(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [polling, setPolling] = useState(false)

  const createOrder = async (method: string) => {
    setError('')
    setCreating(true)
    try {
      const { data } = await api.post('/payments/orders/create', { tier, period, paymentMethod: method })
      if (!data.success) throw new Error(data.message || '下单失败')
      setOrder(data.order)
      pollStatus(data.order.outTradeNo)
    } catch (err: any) {
      setError(err?.response?.data?.message || err.message || '下单失败')
    } finally {
      setCreating(false)
    }
  }

  const pollStatus = (outTradeNo: string) => {
    setPolling(true)
    const startedAt = Date.now()
    const timer = setInterval(async () => {
      try {
        const { data } = await api.get(`/payments/orders/${outTradeNo}`)
        if (data?.order?.status === 'paid' || data?.order?.status === 'success') {
          clearInterval(timer)
          alert('支付成功，套餐已升级！')
          navigate('/app/dashboard')
          onClose()
        }
        if (Date.now() - startedAt > 5 * 60 * 1000) {
          clearInterval(timer)
          setPolling(false)
        }
      } catch (_) {}
    }, 3000)
  }

  useEffect(() => {
    createOrder(paymentMethod)
  }, [paymentMethod])

  return (
    <div className="fixed inset-0 bg-ink-900/40 z-50 grid place-items-center p-4">
      <div className="card w-full max-w-md">
        <div className="card-body">
          <h2 className="text-xl font-bold text-ink-700 mb-1">支付订单</h2>
          <p className="text-sm text-ink-400 mb-5">{tier} · {period === 'monthly' ? '月付' : period === 'quarterly' ? '季付' : '年付'}</p>

          <div className="flex gap-2 mb-5 p-1 bg-warm-100 rounded-xl">
            <button
              onClick={() => onPaymentMethodChange('wxpay')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${paymentMethod === 'wxpay' ? 'bg-white text-ink-700 shadow' : 'text-ink-500'}`}
            >微信支付</button>
            <button
              onClick={() => onPaymentMethodChange('alipay')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${paymentMethod === 'alipay' ? 'bg-white text-ink-700 shadow' : 'text-ink-500'}`}
            >支付宝</button>
          </div>

          {creating ? (
            <div className="text-center py-8 text-ink-400">下单中…</div>
          ) : order ? (
            <div className="text-center">
              <div className="text-3xl font-bold text-coral-600 mb-3">¥{(order.amountCents / 100).toFixed(2)}</div>
              <div className="bg-warm-50 p-4 rounded-xl">
                <div className="text-xs text-ink-400 mb-2">扫码支付</div>
                <div className="w-48 h-48 mx-auto bg-white rounded-lg grid place-items-center border border-warm-200">
                  <div className="text-xs text-ink-400 break-all p-3">{order.codeUrl}</div>
                </div>
                <div className="text-xs text-ink-400 mt-2">订单号：{order.outTradeNo}</div>
              </div>
              {polling && <div className="text-sm text-ink-500 mt-3">⏳ 等待支付确认…（最长 5 分钟）</div>}
            </div>
          ) : null}

          {error && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg mt-3">{error}</div>}

          <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-warm-100">
            <button onClick={onClose} className="btn-secondary">取消</button>
          </div>
        </div>
      </div>
    </div>
  )
}
