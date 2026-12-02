/**
 * useCategories —— 分类列表（全局共享 + 只请求一次）
 *
 * 分类数据很少变化，但首页、分类页、搜索页都要用。
 * 把 ref 定义在函数外面（模块作用域），所有调用 useCategories() 的组件拿到的是同一份数据，
 * 第一次调用时请求接口，之后直接复用缓存，不会重复请求。
 */
import { ref, readonly } from 'vue'
import { getCategories } from '@/api/product'
import { getCategoryName } from '@/utils/categoryMap'

const categories = ref([])
const loading = ref(false)
const error = ref(null)
let pending = null

async function fetchCategories(force = false) {
  if (pending) return pending
  if (categories.value.length && !force) return categories.value

  loading.value = true
  error.value = null
  pending = getCategories()
    .then((list) => {
      // 接口返回 [{ slug, name, url }]，这里补上中文显示名
      categories.value = (Array.isArray(list) ? list : []).map((c) => {
        // 兼容旧版接口直接返回字符串数组的情况
        const slug = typeof c === 'string' ? c : c.slug
        const enName = typeof c === 'string' ? c : c.name
        return { slug, enName, name: getCategoryName(slug, enName) }
      })
      return categories.value
    })
    .catch((e) => {
      error.value = e
      return []
    })
    .finally(() => {
      loading.value = false
      pending = null
    })
  return pending
}

export function useCategories() {
  if (!categories.value.length && !pending) fetchCategories()
  return {
    categories: readonly(categories),
    loading: readonly(loading),
    error: readonly(error),
    reload: () => fetchCategories(true),
  }
}
