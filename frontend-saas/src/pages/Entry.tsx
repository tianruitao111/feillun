import { Link } from 'react-router-dom'

/**
 * 飞轮商业版独立入口页（仅 feilun.ltyfa.top 使用，与内部 XHS-MATRIX 完全分离）
 */
export default function Entry() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-warm-50 via-white to-coral-50/30">
      <header className="border-b border-warm-100 bg-white/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-coral-gradient grid place-items-center text-white text-lg font-bold shadow-sm">
              飞
            </div>
            <div>
              <div className="font-bold text-ink-700 leading-tight">飞轮笔记</div>
              <div className="text-xs text-ink-400">商业版 · feilun.ltyfa.top</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-ink-600 hover:text-coral-600 px-3 py-2">
              登录
            </Link>
            <Link to="/register" className="btn-primary text-sm px-4 py-2">
              免费注册
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-16 md:py-24">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-coral-50 text-coral-700 text-xs font-medium mb-6">
              对外商业版 · 与内部员工系统独立
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-ink-700 leading-tight mb-6">
              把你的生意
              <span className="bg-coral-gradient bg-clip-text text-transparent">沉淀成 AI 资产</span>
              <br />
              让笔记越写越懂你
            </h1>
            <p className="text-lg text-ink-500 leading-relaxed mb-8">
              飞轮笔记面向商家与创作者：产品档案、客户画像、风格偏好一次配置，AI 自动复用。
              注册即可试用，无需安装内部版客户端。
            </p>
            <div className="flex flex-wrap gap-4">
              <Link to="/register" className="btn-primary px-8 py-3 text-base">
                立即免费试用
              </Link>
              <Link to="/login" className="btn-secondary px-8 py-3 text-base">
                已有账号，登录
              </Link>
              <Link to="/home" className="text-sm text-coral-600 hover:underline self-center">
                查看完整介绍 →
              </Link>
            </div>
            <p className="mt-8 text-sm text-ink-400">
              官方入口：<span className="text-coral-600 font-medium">https://feilun.ltyfa.top</span>
            </p>
          </div>

          <div className="card shadow-xl border-warm-100">
            <div className="card-body space-y-5">
              <h2 className="text-xl font-bold text-ink-700">飞轮怎么转？</h2>
              {[
                ['1', '配置资产', '录入产品、客户、行业偏好'],
                ['2', 'AI 创作', '四种引擎模式一键出稿'],
                ['3', '发布回流', '采纳反馈让 AI 越写越准'],
              ].map(([n, title, desc]) => (
                <div key={n} className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-coral-100 text-coral-700 grid place-items-center text-sm font-bold shrink-0">
                    {n}
                  </div>
                  <div>
                    <div className="font-semibold text-ink-700">{title}</div>
                    <div className="text-sm text-ink-500">{desc}</div>
                  </div>
                </div>
              ))}
              <div className="pt-4 border-t border-warm-100">
                <div className="text-xs text-ink-400 leading-relaxed">
                  内部员工请使用 <span className="text-ink-600">xhs.ltyfa.top</span> 或
                  <span className="text-ink-600"> 47.104.157.190</span>，勿在此注册内部账号。
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
