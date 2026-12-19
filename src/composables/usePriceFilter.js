/**
 * usePriceFilter —— 客户端价格区间筛选
 *
 * 为什么放在客户端做？DummyJSON 没有提供按价格区间查询的参数（没有 minPrice / maxPrice），
 * 所以只能在已经拿到的数据上用 Array.filter 过滤。
 * - 分类页、搜索页一次取回了全部结果，所以筛选结果是完整的；
 * - 全部商品页是分页加载的，只能筛选当前页，页面上会明确提示这一点。
 */
import { ref, computed, unref } from 'vue'
import { filterByPrice, priceRangeLabel } from '@/utils/sort'
import { toast } from '@/utils/feedback'

export function usePriceFilter(source) {
  const min = ref(null)
  const max = ref(null)

  const active = computed(() => min.value !== null || max.value !== null)
  const filtered = computed(() => {
    const list = unref(source) || []
    return active.value ? filterByPrice(list, min.value, max.value) : list
  })

  /** 应用筛选：空值表示不限；最小值大于最大值时自动交换，并提示用户调整后的区间 */
  function apply({ min: lo, max: hi }) {
    const parse = (v) =>
      v === '' || v === null || v === undefined || Number.isNaN(Number(v))
        ? null
        : Math.max(0, Number(v))
    let a = parse(lo)
    let b = parse(hi)
    if (a !== null && b !== null && a > b) {
      ;[a, b] = [b, a]
      toast.info(`已自动调整为 ${priceRangeLabel(a, b)}`)
    }
    min.value = a
    max.value = b
  }

  function reset() {
    min.value = null
    max.value = null
  }

  return { min, max, active, filtered, apply, reset }
}
