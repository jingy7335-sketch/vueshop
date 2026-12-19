/**
 * 浏览与搜索历史 Store
 * - recent：最近浏览的商品（进入详情页时记录，最新的在前，最多 12 件，重复浏览会移到最前面）
 * - keywords：搜索历史（最新的在前，忽略大小写去重，最多 8 个）
 * 和购物车、收藏夹一样用 watch 持久化到 LocalStorage
 */
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { storage, STORAGE_KEYS } from '@/utils/storage'
import { MAX_RECENT, MAX_KEYWORDS } from '@/utils/constants'
import { getProductName } from '@/utils/productNames'

/** 只保留展示需要的字段，避免把评论等大字段写进 LocalStorage */
function toSnapshot(p) {
  return {
    id: Number(p.id),
    title: p.title,
    titleEn: p.titleEn,
    price: p.price,
    thumbnail: p.thumbnail,
    category: p.category,
    rating: p.rating,
    stock: p.stock,
    brand: p.brand,
  }
}

function loadList(key, check) {
  const raw = storage.get(key, [])
  return Array.isArray(raw) ? raw.filter(check) : []
}

export const useHistoryStore = defineStore('history', () => {
  const recent = ref(
    loadList(STORAGE_KEYS.RECENT, (i) => i && Number.isFinite(Number(i.id))).map((i) => ({
      ...i,
      title: getProductName(i.id, i.title), // 旧数据里的英文标题换成中文名
    })),
  )
  const keywords = ref(
    loadList(STORAGE_KEYS.SEARCH_HISTORY, (k) => typeof k === 'string' && k.trim()),
  )

  /** 记录一次浏览：已存在则移到最前面 */
  function addRecent(product) {
    if (!product || product.id === undefined) return
    const item = toSnapshot(product)
    recent.value = [item, ...recent.value.filter((i) => i.id !== item.id)].slice(0, MAX_RECENT)
  }

  function clearRecent() {
    recent.value = []
  }

  /** 记录一次搜索：忽略大小写去重，最新的放最前面 */
  function addKeyword(word) {
    const k = String(word || '').trim()
    if (!k) return
    const lower = k.toLowerCase()
    keywords.value = [k, ...keywords.value.filter((x) => x.toLowerCase() !== lower)].slice(
      0,
      MAX_KEYWORDS,
    )
  }

  function removeKeyword(word) {
    keywords.value = keywords.value.filter((x) => x !== word)
  }

  function clearKeywords() {
    keywords.value = []
  }

  watch(recent, (v) => storage.set(STORAGE_KEYS.RECENT, v))
  watch(keywords, (v) => storage.set(STORAGE_KEYS.SEARCH_HISTORY, v))

  return { recent, keywords, addRecent, clearRecent, addKeyword, removeKeyword, clearKeywords }
})
