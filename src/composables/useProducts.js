/**
 * useProducts —— 商品列表的通用逻辑（分页 / 加载更多 / 加载状态 / 错误 / 重试）
 *
 * 首页、全部商品、分类、搜索四个页面的数据来源不同（调用的接口不同），
 * 但"怎么分页、怎么显示加载中、失败了怎么重试"是一样的，所以抽成组合式函数，
 * 页面只需要传入一个 fetcher（真正去请求数据的函数）。
 *
 * 分页参数换算：第 page 页 → skip = (page - 1) * pageSize，limit = pageSize
 *   例如每页 12 条，第 3 页 → skip = 24，请求 /products?limit=12&skip=24
 *
 * @param {(params: {limit:number, skip:number}) => Promise<{products:any[], total:number}>} fetcher
 * @param {{ pageSize?: number }} options
 */
import { ref, shallowRef, computed } from 'vue'

export function useProducts(fetcher, { pageSize = 12 } = {}) {
  const products = shallowRef([])
  const total = ref(0)
  const page = ref(1)
  const loading = ref(false) // 整页加载（首次加载 / 翻页 / 切换条件）
  const loadingMore = ref(false) // "加载更多"追加加载
  const error = ref(null)

  let requestId = 0
  let lastAction = { page: 1, append: false }

  const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
  /** 已加载数量小于总数，说明还有下一页 */
  const hasMore = computed(() => products.value.length < total.value)

  async function fetchPage(targetPage, append) {
    const id = ++requestId
    lastAction = { page: targetPage, append }
    error.value = null
    if (append) loadingMore.value = true
    else loading.value = true

    try {
      const res = await fetcher({ limit: pageSize, skip: (targetPage - 1) * pageSize })
      if (id !== requestId) return // 已经有更新的请求了，丢弃这次的旧结果
      const list = Array.isArray(res?.products) ? res.products : []
      // 追加模式把新一页拼在后面；替换模式直接替换
      products.value = append ? [...products.value, ...list] : list
      total.value = Number(res?.total) || 0
      page.value = targetPage
    } catch (e) {
      if (id !== requestId) return
      error.value = e
      if (!append) {
        products.value = []
        total.value = 0
      }
    } finally {
      if (id === requestId) {
        loading.value = false
        loadingMore.value = false
      }
    }
  }

  /** 加载第 n 页（替换当前列表） */
  const load = (targetPage = 1) => fetchPage(targetPage, false)

  /** 加载更多：请求下一页并追加到列表末尾 */
  function loadMore() {
    if (!hasMore.value || loadingMore.value || loading.value) return
    return fetchPage(page.value + 1, true)
  }

  /** 重试上一次失败的操作 */
  const retry = () => fetchPage(lastAction.page, lastAction.append)

  return {
    products,
    total,
    page,
    pageSize,
    totalPages,
    hasMore,
    loading,
    loadingMore,
    error,
    load,
    loadMore,
    retry,
  }
}
