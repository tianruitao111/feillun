import LegalLayout from './LegalLayout'

export default function Refund() {
  return (
    <LegalLayout title="飞轮笔记 · 退款政策">
      <p className="text-sm text-ink-400 mb-6">
        生效日期：2026 年 5 月 1 日 · 最新更新：2026 年 5 月 23 日
        <br />
        <strong className="text-coral-600">⚠️ 正式上线前需由执业律师 review。</strong>
      </p>

      <h2>1. 7 天无理由退款</h2>
      <p>购买套餐后 7 个自然日内，若您：</p>
      <ul>
        <li>已使用本套餐积分不超过 10%</li>
        <li>未将本服务用于任何违法、违规、商业转售用途</li>
      </ul>
      <p>则可申请全额退款。退款将原路退回您的支付账户，3-7 个工作日到账。</p>

      <h2>2. 按比例退款</h2>
      <p>超过 7 天但未到期：</p>
      <ul>
        <li>按"剩余天数 / 总天数"比例计算可退金额</li>
        <li>扣除已用积分对应的金额</li>
        <li>扣除支付通道手续费（约 0.6%）</li>
      </ul>

      <h2>3. 不予退款的情况</h2>
      <ul>
        <li>已使用积分超过本套餐积分 50% 的</li>
        <li>有违规行为（被冻结/封禁的账号）</li>
        <li>套餐已到期 / 已自然消耗完毕</li>
        <li>充值的"积分包"（非订阅类）一经购买不退</li>
      </ul>

      <h2>4. 退款流程</h2>
      <ol>
        <li>登录飞轮笔记 → 账户中心 → 我的订单</li>
        <li>点击需退款的订单 → 申请退款</li>
        <li>填写退款理由（必填）</li>
        <li>等待客服在 1 个工作日内审核</li>
        <li>审核通过后 3-7 个工作日到账</li>
      </ol>

      <h2>5. 申诉</h2>
      <p>若您对退款决定有异议，可发邮件至 service@feilunbiji.com 申诉，附订单号和详细情况说明。</p>

      <h2>6. 联系</h2>
      <p>客服微信 feilun_help · 工作时间 10:00-22:00 · 24 小时内回复</p>
    </LegalLayout>
  )
}
