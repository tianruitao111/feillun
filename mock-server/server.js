/**
 * 飞轮 SaaS Mock API — 端口 5000
 * 仅实现协作者 UI 开发所需的最小接口子集
 */
import express from 'express'
import cors from 'cors'

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json({ limit: '2mb' }))

const DEMO_USER = {
  id: 1,
  email: 'demo@feilun.test',
  phone: null,
  nickname: '演示用户',
  subscriptionTier: 'pro',
  subscriptionExpiresAt: '2027-12-31T00:00:00.000Z',
  currentCredits: 88,
  totalCreditsUsed: 12,
  settings: {},
  workerToken: 'mock-worker-token',
  status: 'active',
  lastLoginAt: new Date().toISOString(),
  createdAt: '2026-01-01T00:00:00.000Z',
  capabilities: {
    tier: 'pro',
    tierLabel: '专业版',
    modes: ['express', 'guided', 'scheduled', 'by_ref', 'competitor'],
    batch: true,
    canExpress: true,
    canGuided: true,
    canScheduledGenerate: true,
    canByRef: true,
    canPublish: true,
    canCompetitor: true,
    competitorLimit: 5,
    accountLimit: 3,
    productLimit: 10,
    personaLimit: 10,
    monthlyCredits: 200,
  },
}

let notes = [
  {
    id: 101,
    title: 'Mock 示例笔记：周末探店',
    content: '这是一段 Mock 正文，用于预览 UI。',
    topics: '#探店 #美食',
    coverUrl: null,
    imageUrls: [],
    pages: [{ pageNo: 1, title: '封面', content: 'Mock 封面文案' }],
    industryId: 'food',
    generationMode: 'express',
    status: 'draft',
    publishedTaskId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
]

function auth(req, res, next) {
  const h = req.headers.authorization || ''
  if (!h.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: '未登录', code: 'UNAUTHORIZED' })
  }
  req.saasUser = DEMO_USER
  next()
}

app.get('/api/saas/health', (_req, res) => {
  res.json({ success: true, service: 'saas-mock', version: 'mock-1.0', timestamp: new Date().toISOString() })
})

app.post('/api/saas/auth/login', (req, res) => {
  const { identifier, password } = req.body || {}
  if (identifier === 'demo@feilun.test' && password === 'demo123456') {
    return res.json({ success: true, token: 'mock-jwt-token', user: DEMO_USER })
  }
  res.status(400).json({ success: false, message: '账号或密码错误' })
})

app.post('/api/saas/auth/register', (req, res) => {
  res.json({ success: true, token: 'mock-jwt-token', user: { ...DEMO_USER, nickname: req.body?.nickname || '新用户' } })
})

app.get('/api/saas/auth/me', auth, (req, res) => {
  res.json({ success: true, user: req.saasUser })
})

app.get('/api/saas/assets/products', auth, (_req, res) => {
  res.json({ success: true, products: [{ id: 1, name: 'Mock 产品', industryId: 'food', payload: {}, status: 'active' }] })
})

app.get('/api/saas/assets/personas', auth, (_req, res) => {
  res.json({ success: true, personas: [{ id: 1, name: 'Mock 画像', payload: {}, status: 'active' }] })
})

app.get('/api/saas/assets/style-preference', auth, (_req, res) => {
  res.json({
    success: true,
    preference: {
      industry: 'food',
      tonePreference: 'friendly',
      coverStylePreference: '',
      onboardingCompleted: true,
    },
  })
})

app.get('/api/saas/generate/notes', auth, (_req, res) => {
  res.json({ success: true, notes })
})

app.get('/api/saas/generate/notes/:id', auth, (req, res) => {
  const note = notes.find(n => String(n.id) === req.params.id)
  if (!note) return res.status(404).json({ success: false, message: '笔记不存在' })
  res.json({ success: true, note })
})

app.post('/api/saas/generate/express', auth, (req, res) => {
  const topic = req.body?.topic || '未命名主题'
  const note = {
    id: Date.now(),
    title: `Mock：${topic}`,
    content: `关于「${topic}」的 Mock 生成正文。`,
    topics: `#${topic}`,
    coverUrl: null,
    imageUrls: [],
    pages: [{ pageNo: 1, title: topic, content: 'Mock 页内容' }],
    industryId: 'food',
    generationMode: 'express',
    status: 'draft',
    publishedTaskId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  notes = [note, ...notes]
  res.json({ success: true, note, creditsRemaining: DEMO_USER.currentCredits - 1 })
})

app.get('/api/saas/formulas/by-industry', auth, (_req, res) => {
  res.json({
    success: true,
    formulas: [{ id: 's_mock1', displayName: 'Mock 公式', shortDesc: '示例结构' }],
  })
})

app.get('/api/saas/cover-styles', auth, (_req, res) => {
  res.json({ success: true, styles: [{ id: 'mock:1', displayName: 'Mock 风格' }] })
})

app.get('/api/saas/payments/subscriptions', auth, (_req, res) => {
  res.json({
    success: true,
    tiers: [
      { key: 'free', label: '免费版', monthlyCredits: 10, priceCents: 0 },
      { key: 'pro', label: '专业版', monthlyCredits: 200, priceCents: 9900 },
    ],
  })
})

app.use('/api/saas', (_req, res) => {
  res.status(501).json({
    success: false,
    message: 'Mock 未实现该接口，请查阅 docs/API.md 或在 Issue 中申请',
    code: 'MOCK_NOT_IMPLEMENTED',
  })
})

app.listen(PORT, () => {
  console.log(`Feillun Mock API → http://127.0.0.1:${PORT}/api/saas/health`)
  console.log('测试账号: demo@feilun.test / demo123456')
})
