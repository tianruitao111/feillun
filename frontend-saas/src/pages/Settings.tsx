import { useEffect, useState } from 'react'
import api from '@/lib/api'

// ── 类型定义 ───────────────────────────────────────────────────────────────
type ProviderType = 'text' | 'image' | 'vision' | 'video'

interface ProviderConfig {
  id: number
  providerName: string
  providerType: ProviderType
  type: string
  apiKeyMasked: string
  baseUrl?: string
  model?: string
  endpointType?: string
  accessKeyMasked?: string | null
  secretKeyMasked?: string | null
  promptStyle?: string
  // 视频字段
  duration?: number
  ratio?: string
  resolution?: string
  generateAudio?: boolean
  // 图像扩展
  quality?: string
  cfgScale?: number
  numImages?: number
  watermark?: boolean
}

interface BucketData {
  active: string
  providers: ProviderConfig[]
}

interface AllProviders {
  text: BucketData
  image: BucketData
  vision: BucketData
  video: BucketData
}

interface PlatformSearchInfo {
  managed: boolean
  provider: string
  webSearchAvailable: boolean
  xhsDataAvailable: boolean
  note: string
}

// ── 引擎元信息 ─────────────────────────────────────────────────────────────
const ENGINE_META: Record<ProviderType, {
  icon: string
  title: string
  subtitle: string
  protocols: { value: string; label: string }[]
  // 品牌预设：用户点击后自动填入 base_url / model
  presets: { id: string; label: string; brand: string; type: string; base_url: string; model: string; endpoint_type?: string }[]
}> = {
  text: {
    icon: '📝',
    title: '文案生成引擎',
    subtitle: '大纲 / 标题 / 正文 的实际 LLM 调用，用您配置的模型',
    protocols: [
      { value: 'openai_compatible', label: 'OpenAI 兼容（豆包/通义/智谱/DeepSeek/Claude 等）' },
      { value: 'google_gemini', label: 'Google Gemini' },
    ],
    presets: [
      { id: 'doubao_v16', label: '豆包 1.6', brand: 'doubao', type: 'openai_compatible', base_url: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-pro-128k' },
      { id: 'qwen_max', label: '通义千问 Max', brand: 'qwen', type: 'openai_compatible', base_url: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-max' },
      { id: 'glm_4', label: '智谱 GLM-4', brand: 'glm', type: 'openai_compatible', base_url: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-plus' },
      { id: 'deepseek_v3', label: 'DeepSeek V3', brand: 'deepseek', type: 'openai_compatible', base_url: 'https://api.deepseek.com', model: 'deepseek-chat' },
      { id: 'gemini_2_flash', label: 'Gemini 2.0 Flash', brand: 'gemini', type: 'google_gemini', base_url: '', model: 'gemini-2.0-flash-exp' },
    ],
  },
  image: {
    icon: '🎨',
    title: '图像生成引擎',
    subtitle: '生成笔记封面图 / 配图',
    protocols: [
      { value: 'image_api', label: 'Seedream（火山方舟图像 API）' },
      { value: 'dashscope_wanx', label: '通义万相（阿里云 DashScope）' },
      { value: 'jimeng_enterprise', label: '即梦企业版（AK/SK）' },
      { value: 'google_genai', label: 'Google GenAI / Imagen' },
      { value: 'openai_compatible', label: 'OpenAI 兼容' },
    ],
    presets: [
      { id: 'seedream_45', label: 'Seedream 4.5', brand: 'seedream', type: 'image_api', base_url: 'https://ark.cn-beijing.volces.com/api/v3', model: 'seedream-4-0-250828' },
      { id: 'wanx_27', label: '通义万相 Wan 2.7', brand: 'wanx', type: 'dashscope_wanx', base_url: 'https://dashscope.aliyuncs.com/api/v1', model: 'wan2.7-t2i' },
    ],
  },
  vision: {
    icon: '👁️',
    title: '视觉理解引擎',
    subtitle: '识别封面图、读取竞品截图、对比设计 DNA',
    protocols: [
      { value: 'vision_api', label: '火山方舟图片识别 API' },
    ],
    presets: [
      { id: 'doubao_vision', label: '豆包视觉理解', brand: 'doubao_vision', type: 'vision_api', base_url: 'https://ark.cn-beijing.volces.com/api/v3', model: 'ep-XXX（替换为您的接入点 ID）', endpoint_type: '/responses' },
    ],
  },
  video: {
    icon: '🎬',
    title: 'AI 视频引擎',
    subtitle: '本期可保存配置；视频生成功能即将上线',
    protocols: [
      { value: 'video_api', label: 'Seedance 2.0（火山方舟视频 API）' },
    ],
    presets: [
      { id: 'seedance_pro', label: 'Seedance 2.0 Pro', brand: 'seedance', type: 'video_api', base_url: 'https://ark.cn-beijing.volces.com/api/v3', model: 'ep-XXX（视频接入点 ID）' },
    ],
  },
}

// ── 主组件 ─────────────────────────────────────────────────────────────────
export default function Settings() {
  const [all, setAll] = useState<AllProviders | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchInfo, setSearchInfo] = useState<PlatformSearchInfo | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const [r1, r2] = await Promise.all([
        api.get('/provider-configs'),
        api.get('/provider-configs/platform-search-info'),
      ])
      setAll(r1.data.data)
      setSearchInfo(r2.data.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (loading) return <div className="p-8 text-ink-400">加载中…</div>

  return (
    <div className="p-8 max-w-6xl">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-ink-700">⚙️ 系统设置</h1>
        <p className="text-sm text-ink-400 mt-1">
          配置自己的大模型 API Key，让 AI 用您的额度跑生成。<span className="text-coral-600 font-medium">所有 Key 加密存储，仅您可见。</span>
        </p>
      </header>

      {/* 联网搜索说明卡（只读，由平台统一提供） */}
      {searchInfo && <PlatformSearchCard info={searchInfo} />}

      {/* 4 类引擎卡片 */}
      <div className="grid grid-cols-1 gap-5 mt-6">
        {(['text', 'image', 'vision'] as ProviderType[]).map(type => (
          <EngineCard
            key={type}
            type={type}
            bucket={all?.[type]}
            onChange={load}
          />
        ))}
      </div>
    </div>
  )
}

// ── 平台联网搜索说明 ───────────────────────────────────────────────────────
function PlatformSearchCard({ info }: { info: PlatformSearchInfo }) {
  return (
    <div className="card mb-6 border-l-4 border-coral-300">
      <div className="card-body">
        <div className="flex items-start gap-4">
          <div className="text-3xl">🌐</div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-base font-bold text-ink-700">联网搜索与行业洞察</h3>
              <span className="text-xs px-2 py-0.5 rounded-full bg-morandi-100 text-morandi-700">由平台统一提供</span>
            </div>
            <p className="text-sm text-ink-500 mb-3">{info.note}</p>
            <div className="flex gap-3 text-xs">
              <div className={`px-3 py-1 rounded-full ${info.webSearchAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-warm-100 text-ink-400'}`}>
                {info.webSearchAvailable ? '✓' : '○'} 实时联网搜索
              </div>
              <div className={`px-3 py-1 rounded-full ${info.xhsDataAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-warm-100 text-ink-400'}`}>
                {info.xhsDataAvailable ? '✓' : '○'} 小红书行业数据
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── 引擎卡片（一类引擎一张） ───────────────────────────────────────────────
function EngineCard({ type, bucket, onChange }: { type: ProviderType; bucket?: BucketData; onChange: () => void }) {
  const meta = ENGINE_META[type]
  const [editing, setEditing] = useState<ProviderConfig | null>(null)
  const [showNew, setShowNew] = useState(false)
  const providers = bucket?.providers || []
  const activeName = bucket?.active || ''

  const handleSetActive = async (providerName: string) => {
    await api.put('/provider-configs/active', { provider_type: type, provider_name: providerName })
    onChange()
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除此 provider 配置？')) return
    await api.delete(`/provider-configs/${id}`)
    onChange()
  }

  return (
    <div className="card">
      <div className="card-body">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-start gap-3">
            <div className="text-2xl">{meta.icon}</div>
            <div>
              <h3 className="text-base font-bold text-ink-700">{meta.title}</h3>
              <p className="text-xs text-ink-400 mt-0.5">{meta.subtitle}</p>
            </div>
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="text-sm text-coral-600 hover:text-coral-700 font-medium"
          >
            ＋ 新增配置
          </button>
        </div>

        {providers.length === 0 ? (
          <div className="text-center py-6 bg-warm-50 rounded-xl">
            <p className="text-sm text-ink-400 mb-2">还未配置 {meta.title}</p>
            <p className="text-xs text-ink-300">
              未配置时使用平台试用配额（消耗 credits）；配置后用您自己的 API Key，不再消耗 credits
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {providers.map(p => (
              <div
                key={p.id}
                className={`flex items-center justify-between p-3 rounded-xl border transition ${
                  p.providerName === activeName ? 'border-coral-300 bg-coral-50' : 'border-warm-100 bg-white hover:border-warm-200'
                }`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  {p.providerName === activeName && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-coral-500 text-white shrink-0">激活中</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-ink-700">{p.providerName}</div>
                    <div className="text-xs text-ink-400 truncate">
                      {p.type} · {p.model || 'no-model'} · Key: {p.apiKeyMasked}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-3">
                  {p.providerName !== activeName && (
                    <button
                      onClick={() => handleSetActive(p.providerName)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-warm-100 hover:bg-warm-200 text-ink-600"
                    >
                      设为激活
                    </button>
                  )}
                  <button
                    onClick={() => setEditing(p)}
                    className="text-xs px-3 py-1.5 rounded-lg text-ink-500 hover:bg-warm-100"
                  >
                    编辑
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="text-xs px-3 py-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {(showNew || editing) && (
        <ProviderEditorModal
          type={type}
          existing={editing}
          onClose={() => { setShowNew(false); setEditing(null) }}
          onSaved={() => { setShowNew(false); setEditing(null); onChange() }}
        />
      )}
    </div>
  )
}

// ── 编辑/新增弹窗 ──────────────────────────────────────────────────────────
function ProviderEditorModal({
  type, existing, onClose, onSaved,
}: {
  type: ProviderType
  existing: ProviderConfig | null
  onClose: () => void
  onSaved: () => void
}) {
  const meta = ENGINE_META[type]
  const [form, setForm] = useState({
    provider_name: existing?.providerName || '',
    type: existing?.type || meta.protocols[0].value,
    api_key: existing?.apiKeyMasked || '',
    base_url: existing?.baseUrl || '',
    model: existing?.model || '',
    endpoint_type: existing?.endpointType || '',
    // image extras
    access_key: existing?.accessKeyMasked || '',
    secret_key: existing?.secretKeyMasked || '',
    quality: existing?.quality || '',
    // video extras
    duration: existing?.duration || 5,
    ratio: existing?.ratio || '9:16',
    resolution: existing?.resolution || '1080p',
    generate_audio: existing?.generateAudio || false,
  })
  const [submitting, setSubmitting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null)

  const applyPreset = (preset: typeof meta.presets[0]) => {
    setForm(f => ({
      ...f,
      type: preset.type,
      base_url: preset.base_url,
      model: preset.model,
      endpoint_type: preset.endpoint_type || f.endpoint_type,
      provider_name: f.provider_name || preset.id,
    }))
  }

  const handleSave = async () => {
    if (!form.provider_name.trim()) { alert('请填写 provider 标识'); return }
    if (!existing && (!form.api_key || form.api_key.includes('***'))) {
      alert('请填写完整 API Key')
      return
    }
    setSubmitting(true)
    try {
      const payload: any = {
        provider_type: type,
        provider_name: form.provider_name.trim(),
        type: form.type,
        base_url: form.base_url,
        model: form.model,
        endpoint_type: form.endpoint_type,
      }
      // 仅当 api_key 不是 mask 时才提交（mask 形式让后端保留原值）
      if (form.api_key && !form.api_key.includes('***')) payload.api_key = form.api_key

      if (form.type === 'jimeng_enterprise') {
        if (form.access_key && !form.access_key.includes('***')) payload.access_key = form.access_key
        if (form.secret_key && !form.secret_key.includes('***')) payload.secret_key = form.secret_key
      }

      if (type === 'video') {
        payload.duration = Number(form.duration) || 5
        payload.ratio = form.ratio
        payload.resolution = form.resolution
        payload.generate_audio = !!form.generate_audio
      }

      await api.post('/provider-configs', payload)
      onSaved()
    } catch (e: any) {
      alert('保存失败：' + (e?.response?.data?.message || e.message))
    } finally {
      setSubmitting(false)
    }
  }

  const handleTest = async () => {
    if (type === 'video') {
      setTestResult({ ok: false, msg: '视频引擎暂不支持一键测试（耗时较长），请保存后通过实际生成验证。' })
      return
    }
    if (!form.api_key || form.api_key.includes('***')) {
      setTestResult({ ok: false, msg: '请先填写完整 API Key（不能是 mask 形式）' })
      return
    }
    setTestResult({ ok: true, msg: type === 'image' ? '测试中…（生成 1 张测试图，约 5-15 秒）' : '测试中…' })
    try {
      const r = await api.post('/provider-configs/test', {
        provider_type: type,
        type: form.type,
        api_key: form.api_key,
        base_url: form.base_url,
        model: form.model,
        endpoint_type: form.endpoint_type,
        prompt_style: (form as any).prompt_style,
        quality: form.quality,
      })
      if (r.data.ok) {
        const detail = type === 'text' ? `回复: ${r.data.replyPreview || '（空）'}`
          : type === 'image' ? `图片 ${r.data.sizeKb || '?'} KB`
          : type === 'vision' ? `描述: ${r.data.replyPreview || '（空）'}`
          : ''
        setTestResult({ ok: true, msg: `连通成功（${r.data.elapsedMs}ms）${detail ? ' · ' + detail : ''}` })
      } else {
        setTestResult({ ok: false, msg: `连通失败：${r.data.error || '未知错误'}` })
      }
    } catch (e: any) {
      setTestResult({ ok: false, msg: e?.response?.data?.message || e.message })
    }
  }

  return (
    <div className="fixed inset-0 bg-ink-700/40 grid place-items-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-warmer w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-warm-100 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink-700">
            {existing ? '编辑' : '新增'} {meta.title}
          </h2>
          <button onClick={onClose} className="text-ink-400 hover:text-ink-600">✕</button>
        </div>

        <div className="p-6 space-y-5">
          {/* 品牌预设 */}
          {!existing && meta.presets.length > 0 && (
            <div>
              <label className="text-xs text-ink-500 mb-2 block">快速选择品牌（点击自动填入服务地址与模型）</label>
              <div className="flex flex-wrap gap-2">
                {meta.presets.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p)}
                    className="px-3 py-1.5 text-xs rounded-lg bg-warm-100 hover:bg-coral-100 hover:text-coral-700 text-ink-600 transition"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* provider 标识 */}
          <FormField label="provider 标识" hint="您给这个配置起的名字，例如 doubao_v16">
            <input
              type="text"
              value={form.provider_name}
              onChange={e => setForm({ ...form, provider_name: e.target.value })}
              disabled={!!existing}
              className="form-input"
              placeholder="my_doubao"
            />
          </FormField>

          {/* 协议类型 */}
          <FormField label="协议类型">
            <select
              value={form.type}
              onChange={e => setForm({ ...form, type: e.target.value })}
              className="form-input"
            >
              {meta.protocols.map(p => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </FormField>

          {/* base_url */}
          {form.type !== 'google_gemini' && (
            <FormField label="API 地址（base_url）">
              <input
                type="text"
                value={form.base_url}
                onChange={e => setForm({ ...form, base_url: e.target.value })}
                className="form-input"
                placeholder="https://..."
              />
            </FormField>
          )}

          {/* 模型 */}
          <FormField label="模型（model）">
            <input
              type="text"
              value={form.model}
              onChange={e => setForm({ ...form, model: e.target.value })}
              className="form-input"
              placeholder="model 标识"
            />
          </FormField>

          {/* API Key */}
          {form.type !== 'jimeng_enterprise' && (
            <FormField label="API Key" hint={existing ? '留空不修改' : '加密存储，仅您可见'}>
              <input
                type="password"
                value={form.api_key}
                onChange={e => setForm({ ...form, api_key: e.target.value })}
                className="form-input font-mono"
                placeholder={existing ? `${existing.apiKeyMasked}（留空不修改）` : 'sk-...'}
              />
            </FormField>
          )}

          {/* 即梦 AK/SK */}
          {form.type === 'jimeng_enterprise' && (
            <>
              <FormField label="Access Key">
                <input
                  type="password"
                  value={form.access_key}
                  onChange={e => setForm({ ...form, access_key: e.target.value })}
                  className="form-input font-mono"
                />
              </FormField>
              <FormField label="Secret Key">
                <input
                  type="password"
                  value={form.secret_key}
                  onChange={e => setForm({ ...form, secret_key: e.target.value })}
                  className="form-input font-mono"
                />
              </FormField>
            </>
          )}

          {/* endpoint_type */}
          {(form.type === 'openai_compatible' || form.type === 'vision_api') && (
            <FormField label="端点类型（endpoint_type）" hint="如 /chat/completions 或 /responses">
              <input
                type="text"
                value={form.endpoint_type}
                onChange={e => setForm({ ...form, endpoint_type: e.target.value })}
                className="form-input"
                placeholder={form.type === 'vision_api' ? '/responses' : '/chat/completions'}
              />
            </FormField>
          )}

          {/* 视频专属 */}
          {type === 'video' && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <FormField label="时长（秒）">
                  <input
                    type="number"
                    value={form.duration}
                    onChange={e => setForm({ ...form, duration: Number(e.target.value) })}
                    className="form-input"
                    min={3}
                    max={10}
                  />
                </FormField>
                <FormField label="画幅">
                  <select value={form.ratio} onChange={e => setForm({ ...form, ratio: e.target.value })} className="form-input">
                    <option value="9:16">9:16（竖屏）</option>
                    <option value="16:9">16:9（横屏）</option>
                    <option value="1:1">1:1（方形）</option>
                  </select>
                </FormField>
                <FormField label="分辨率">
                  <select value={form.resolution} onChange={e => setForm({ ...form, resolution: e.target.value })} className="form-input">
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                  </select>
                </FormField>
              </div>
              <label className="flex items-center gap-2 text-sm text-ink-600">
                <input
                  type="checkbox"
                  checked={form.generate_audio}
                  onChange={e => setForm({ ...form, generate_audio: e.target.checked })}
                />
                生成原生音频
              </label>
            </>
          )}

          {/* 测试结果 */}
          {testResult && (
            <div className={`p-3 rounded-lg text-sm ${testResult.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
              {testResult.msg}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-warm-100 px-6 py-4 flex items-center justify-between">
          {type === 'text' ? (
            <button
              type="button"
              onClick={handleTest}
              className="text-sm text-ink-500 hover:text-ink-700 underline-offset-2 hover:underline"
            >
              🔗 测试连通
            </button>
          ) : <span />}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="btn-ghost">取消</button>
            <button
              type="button"
              onClick={handleSave}
              disabled={submitting}
              className="btn-primary"
            >
              {submitting ? '保存中…' : '保存'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── 通用表单字段 ───────────────────────────────────────────────────────────
function FormField({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline gap-2 mb-1.5">
        <label className="text-sm font-medium text-ink-700">{label}</label>
        {hint && <span className="text-xs text-ink-400">· {hint}</span>}
      </div>
      {children}
    </div>
  )
}
