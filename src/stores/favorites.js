/**
 * 收藏夹 Store
 * 只保存展示需要的商品快照（id、标题、价格、图片等），存到 LocalStorage。
 */
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { storage, STORAGE_KEYS, fullKey } from '@/utils/storage'
import { getProductName } from '@/utils/productNames'

function sanitize(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((i) => i && Number.isFinite(Number(i.id)))
    .map((i) => ({ ...i, title: getProductName(i.id, i.title) })) // 旧数据里的英文标题换成中文名
}

export const useFavoritesStore = defineStore('favorites', () => {
  const items = ref(sanitize(storage.get(STORAGE_KEYS.FAVORITES, [])))

  /** 用 Set 存 id，判断"是否已收藏"是 O(1)，商品卡片很多时也不会卡 */
  const idSet = computed(() => new Set(items.value.map((i) => i.id)))
  const count = computed(() => items.value.length)
  /** 按收藏时间倒序（最新收藏的在前面） */
  const sortedItems = computed(() => [...items.value].sort((a, b) => b.addedAt - a.addedAt))

  function isFavorite(id) {
    return idSet.value.has(Number(id))
  }

  function add(product) {
    if (!product || isFavorite(product.id)) return
    items.value.push({
      id: product.id,
      title: product.title,
      price: product.price,
      thumbnail: product.thumbnail,
      category: product.category,
      rating: product.rating,
      stock: product.stock,
      brand: product.brand,
      addedAt: Date.now(),
    })
  }

  function remove(id) {
    items.value = items.value.filter((i) => i.id !== Number(id))
  }

  /** 切换收藏状态，返回切换后的状态（true = 已收藏） */
  function toggle(product) {
    if (isFavorite(product.id)) {
      remove(product.id)
      return false
    }
    add(product)
    return true
  }

  function clear() {
    items.value = []
  }

  watch(items, (val) => storage.set(STORAGE_KEYS.FAVORITES, val), { deep: true })

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === fullKey(STORAGE_KEYS.FAVORITES)) {
        items.value = sanitize(storage.get(STORAGE_KEYS.FAVORITES, []))
      }
    })
  }

  return { items, sortedItems, count, isFavorite, add, remove, toggle, clear }
})
