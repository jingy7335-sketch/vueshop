/**
 * 排序选项
 * sortBy / order 会直接作为 DummyJSON 的查询参数（服务端排序），
 * 这样"价格从低到高"在分页时也是全局有序的，而不是只排当前页。
 */
export const SORT_OPTIONS = [
  { value: 'default', label: '综合排序' },
  { value: 'price-asc', label: '价格从低到高', sortBy: 'price', order: 'asc' },
  { value: 'price-desc', label: '价格从高到低', sortBy: 'price', order: 'desc' },
  { value: 'rating-desc', label: '评分最高', sortBy: 'rating', order: 'desc' },
]

/** 把排序选项值转换成接口参数：'price-asc' → { sortBy: 'price', order: 'asc' } */
export function getSortParams(value) {
  const option = SORT_OPTIONS.find((o) => o.value === value)
  if (!option || !option.sortBy) return {}
  return { sortBy: option.sortBy, order: option.order }
}

/** 校验 URL 中的排序参数，非法值回退为默认 */
export function normalizeSort(value) {
  return SORT_OPTIONS.some((o) => o.value === value) ? value : 'default'
}

/**
 * 客户端价格区间过滤
 * min / max 为空（null / ''）时表示不限。
 */
export function filterByPrice(products, min, max) {
  const lo = min === null || min === '' || min === undefined ? -Infinity : Number(min)
  const hi = max === null || max === '' || max === undefined ? Infinity : Number(max)
  return products.filter((p) => p.price >= lo && p.price <= hi)
}

/**
 * 价格区间的显示文字：
 * (100, 500) → "¥100 – ¥500"；(100, null) → "¥100 以上"；(null, 500) → "¥500 以下"；都为空 → ""
 */
export function priceRangeLabel(min, max) {
  const has = (v) => v !== null && v !== undefined && v !== ''
  if (has(min) && has(max)) return `¥${min} – ¥${max}`
  if (has(min)) return `¥${min} 以上`
  if (has(max)) return `¥${max} 以下`
  return ''
}
