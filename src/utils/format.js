/**
 * 金额与数字格式化工具
 *
 * 为什么要"按分计算"？
 * JavaScript 的数字是 IEEE 754 双精度浮点数，0.1 + 0.2 = 0.30000000000000004，
 * 19.99 * 3 + 0.1 * 3 = 60.269999999999996。购物车合计如果直接用元相加，会出现多位小数。
 * 解决办法：先把单价换算成"分"（整数），所有加减乘都用整数完成，最后再除以 100 显示。
 */

/** 元 → 分（四舍五入成整数，消除 19.99 * 100 = 1998.9999999999998 这类误差） */
export function toCents(yuan) {
  const n = Number(yuan)
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 100)
}

/** 分 → 元（返回 number） */
export function fromCents(cents) {
  return Math.round(Number(cents) || 0) / 100
}

/** 单价 × 数量，结果以"分"为单位 */
export function multiplyCents(price, quantity) {
  return toCents(price) * (Number(quantity) || 0)
}

/**
 * 价格格式化：79.9 → "79.90"，36999.99 → "36,999.99"
 * DummyJSON 返回的是模拟数值，这里统一按人民币符号 ¥ 展示。
 */
export function formatAmount(yuan) {
  const n = Number(yuan)
  const safe = Number.isFinite(n) ? n : 0
  return safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** 带货币符号的价格："¥79.90" */
export function formatPrice(yuan) {
  return `¥${formatAmount(yuan)}`
}

/** 评分保留 1 位小数：4.56 → "4.6" */
export function formatRating(rating) {
  const n = Number(rating)
  return Number.isFinite(n) ? n.toFixed(1) : '0.0'
}

/** 日期格式化：2026-12-02T08:00:00Z → "2026-12-02" */
export function formatDate(input) {
  const d = new Date(input)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (v) => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 生成模拟订单号：VS + 年月日时分秒 + 3 位序号，例如 VS20261202143005209 */
export function createOrderNo(seq = 0, date = new Date()) {
  const pad = (v, len = 2) => String(v).padStart(len, '0')
  const stamp =
    date.getFullYear() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  return `VS${stamp}${pad(Number(seq) % 1000, 3)}`
}

/** 角标数字：超过 99 显示 "99+"，例如购物车 120 件 → "99+" */
export function formatBadgeCount(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0))
  return n > 99 ? '99+' : String(n)
}
