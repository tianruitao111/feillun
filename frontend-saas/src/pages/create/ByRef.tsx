import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { generateRequestConfig } from '@/lib/api'
import GenerationProgress, { BY_REF_GENERATION_STEPS, NOTE_GENERATION_STEPS, useSimulatedGenerationProgress } from '@/components/GenerationProgress'
import { runWithGenerationProgress } from '@/lib/runGeneration'
import { industryLabel } from '@/lib/constants'
import { useWorkContextStore } from '@/store/workContext'

interface CoverStyle {
  contentForm: string
  displayName: string
  emoji: string
  description: string
  bestFor: string[]
  samples: { id: string; label: string }[]
}

type Source = 'upload' | 'library'

export default function CreateByRef() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)

  // Source 切换
  const [source, setSource] = useState<Source>('upload')

  // 上传图相关
  const [previewUrl, setPreviewUrl] = useState('')
  const [uploading, setUploading] = useState(false)

  // 封面风格库
  const [styles, setStyles] = useState<CoverStyle[]>([])
  const [stylesLoading, setStylesLoading] = useState(false)
  const [pickedStyleId, setPickedStyleId] = useState('')   // 形如 'bigtext:S22'

  // 资产：继承全局上下文
  const { productAssetId, personaAssetId, productName, personaName } = useWorkContextStore()

  const [intent, setIntent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const genSteps = source === 'upload' ? BY_REF_GENERATION_STEPS : NOTE_GENERATION_STEPS
  const genProgress = useSimulatedGenerationProgress(genSteps, source === 'upload' ? 180_000 : 150_000)

  useEffect(() => {
    if (source !== 'library' || styles.length > 0) return
    setStylesLoading(true)
    api.get('/cover-styles')
      .then(r => setStyles(r.data.styles || []))
      .catch(err => setError('封面风格库加载失败：' + (err?.response?.data?.message || err.message)))
      .finally(() => setStylesLoading(false))
  }, [source])

  const handleUpload = async (file: File) => {
    setError('')
    setUploading(true)
    try {
      const reader = new FileReader()
      reader.onload = () => {
        setPreviewUrl(reader.result as string)
        setUploading(false)
      }
      reader.onerror = () => { setError('图片读取失败'); setUploading(false) }
      reader.readAsDataURL(file)
    } catch (_err) {
      setError('上传失败')
      setUploading(false)
    }
  }

  const handleGenerate = async () => {
    setError('')
    if (source === 'upload' && !previewUrl) { setError('请上传一张你喜欢的封面图'); return }
    if (source === 'library' && !pickedStyleId) { setError('请从封面风格库挑一个风格'); return }
    if (!intent.trim()) { setError('请填写你的内容主题'); return }

    setLoading(true)
    const body: Record<string, unknown> = {
      intent: intent.trim(),
      productAssetId,
      personaAssetId,
    }
    if (source === 'upload') body.referenceImageUrl = previewUrl
    if (source === 'library') body.coverStyleId = pickedStyleId

    const result = await runWithGenerationProgress(genProgress, async () => {
      const { data } = await api.post('/generate/by-ref', body, generateRequestConfig)
      return data
    })
    setLoading(false)
    if (result.ok) {
      navigate(`/app/create/result/${result.data.note!.noteId}`)
    } else {
      setError(result.message)
    }
  }

  return (
    <div className="p-8 max-w-4xl">
      <header className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">🖼️</span>
          <h1 className="text-2xl font-bold text-ink-700">仿写模式</h1>
        </div>
        <p className="text-sm text-ink-400">让 AI 学习一种封面风格，把你的内容套上去</p>
      </header>

      {/* Source 切换 */}
      <div className="flex gap-2 mb-5 p-1 bg-warm-100 rounded-xl w-fit">
        <button
          onClick={() => setSource('upload')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition ${source === 'upload' ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'}`}
        >📥 上传一张图</button>
        <button
          onClick={() => setSource('library')}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition ${source === 'library' ? 'bg-white shadow-deep text-ink-700' : 'text-ink-500'}`}
        >🎨 从封面风格库挑</button>
      </div>

      <div className={`card ${loading ? '' : ''}`}>
        <div className="card-body space-y-5">
          {loading && (
            <GenerationProgress
              steps={genSteps}
              activeStepIndex={genProgress.activeStepIndex}
              progressPercent={genProgress.progressPercent}
              elapsedSec={genProgress.elapsedSec}
              title="仿写模式 · 创作进行中"
              subtitle={source === 'upload' ? '先分析封面风格，再写大纲与正文' : '按封面风格库写大纲与正文'}
              error={error}
            />
          )}

          <div className={loading ? 'opacity-50 pointer-events-none space-y-5' : 'space-y-5'}>
          {source === 'upload' ? (
            // ─ 上传图 ─
            <div>
              <label className="label">第 1 步：上传一张你喜欢的封面图</label>
              {!previewUrl ? (
                <div
                  onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-warm-300 rounded-xl py-12 text-center cursor-pointer hover:border-coral-300 hover:bg-coral-50/30 transition"
                >
                  <div className="text-5xl mb-2">📥</div>
                  <div className="text-ink-700 font-medium mb-1">点击上传图片</div>
                  <div className="text-xs text-ink-400">支持 JPG / PNG，≤ 5MB</div>
                </div>
              ) : (
                <div className="relative">
                  <img src={previewUrl} alt="参考封面" className="max-h-72 mx-auto rounded-xl border border-warm-200" />
                  <button
                    onClick={() => { setPreviewUrl(''); if (fileRef.current) fileRef.current.value = '' }}
                    className="absolute top-2 right-2 px-3 py-1 rounded-full bg-white/90 text-xs hover:bg-white shadow"
                  >重新上传</button>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0]
                  if (file) {
                    if (file.size > 5 * 1024 * 1024) { setError('图片大小不能超过 5MB'); return }
                    handleUpload(file)
                  }
                }}
              />
              {uploading && <div className="text-sm text-ink-400 mt-2">读取中…</div>}
              <div className="text-xs text-ink-400 mt-2">
                AI 会用视觉理解模型从这张图提取色彩、字体、版式、emoji 密度等风格 DNA，再写你的内容
              </div>
            </div>
          ) : (
            // ─ 封面风格库 ─
            <div>
              <label className="label">第 1 步：从风格库挑一个</label>
              {stylesLoading ? (
                <div className="p-6 text-center text-sm text-ink-400">正在加载风格库…</div>
              ) : (
                <div className="grid grid-cols-2 gap-3 max-h-96 overflow-auto pr-1">
                  {styles.map(s => (
                    <div key={s.contentForm} className="border border-warm-200 rounded-xl overflow-hidden">
                      <div className="px-4 py-3 bg-warm-50 flex items-center gap-2">
                        <span className="text-xl">{s.emoji}</span>
                        <div>
                          <div className="font-medium text-ink-700 text-sm">{s.displayName}</div>
                          <div className="text-xs text-ink-400 mt-0.5 line-clamp-1">{s.description}</div>
                        </div>
                      </div>
                      <div className="p-3 space-y-1.5">
                        {s.samples.map(sm => (
                          <button
                            key={sm.id}
                            type="button"
                            onClick={() => setPickedStyleId(pickedStyleId === sm.id ? '' : sm.id)}
                            className={`w-full px-3 py-2 rounded-lg text-left text-xs transition ${
                              pickedStyleId === sm.id
                                ? 'bg-coral-50 border border-coral-400 text-coral-700'
                                : 'bg-white border border-warm-200 text-ink-600 hover:border-warm-300'
                            }`}
                          >
                            {pickedStyleId === sm.id ? '✓ ' : ''}{sm.label}
                          </button>
                        ))}
                        <div className="text-xs text-ink-400 mt-1">
                          适合：{s.bestFor.join(' / ')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="text-xs text-ink-400 mt-2">
                平台精选 8 大封面类型，覆盖小红书 95% 爆款样式
              </div>
            </div>
          )}

          {/* 内容信息 */}
          <div>
            <label className="label">第 2 步：你想写什么？</label>
            <textarea
              className="textarea"
              placeholder="例：我要给海淀的学区房写一篇这个风格的笔记"
              value={intent}
              onChange={e => setIntent(e.target.value)}
            />
          </div>

          {/* 继承全局上下文 */}
          <div>
            <label className="label">第 3 步：产品 / 客户 DNA（来自顶部全局上下文）</label>
            <div className="p-3 rounded-xl bg-warm-50 border border-warm-100 text-sm text-ink-700">
              产品：{productName || '未选'} · 客户：{personaName || '未选'}
              {!productAssetId && (
                <p className="text-xs text-coral-600 mt-1">可在页面顶部「切换上下文」绑定档案</p>
              )}
            </div>
          </div>

          {/* 提示 */}
          <div className="p-4 rounded-xl bg-morandi-50 text-sm text-morandi-700">
            <div className="font-medium mb-1">💡 友好提示</div>
            <ul className="text-xs space-y-1 text-morandi-600">
              <li>· 我们只学习色彩、版式、字体调性等视觉特征，不复制具体文案</li>
              <li>· 请确保你上传的图片不侵犯他人版权（建议使用免费素材或自有素材）</li>
              <li>· 生成结果归属于你，请使用前自行评估合规性</li>
            </ul>
          </div>

          {error && !loading && <div className="text-sm text-coral-600 bg-coral-50 px-3 py-2 rounded-lg">{error}</div>}

          <div className="flex items-center justify-between pt-2 border-t border-warm-100">
            <div className="text-xs text-ink-400">⛽ 消耗 3 积分（含视觉解析）</div>
            <button
              onClick={handleGenerate}
              disabled={loading || (source === 'upload' && !previewUrl) || (source === 'library' && !pickedStyleId)}
              className="btn-primary"
            >
              {loading ? '创作中…' : '开始仿照风格生成 →'}
            </button>
          </div>
          </div>
        </div>
      </div>
    </div>
  )
}
