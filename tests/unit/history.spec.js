/**
 * 浏览/搜索历史 Store 与商品预览缓存
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { nextTick } from 'vue'
import { useHistoryStore } from '@/stores/history'
import { rememberProduct, getPreview, heroName, HERO_NAME } from '@/composables/useProductHero'
import { priceRangeLabel } from '@/utils/sort'

const product = (id) => ({
  id,
  title: `P${id}`,
  price: id,
  thumbnail: '',
  category: 'beauty',
  rating: 4,
  stock: 5,
  reviews: [1, 2],
})

describe('最近浏览', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('最新的在最前面，重复浏览会移到最前，最多保留 12 件', () => {
    const h = useHistoryStore()
    for (let i = 1; i <= 14; i++) h.addRecent(product(i))
    h.addRecent(product(5))
    expect(h.recent).toHaveLength(12)
    expect(h.recent.slice(0, 3).map((p) => p.id)).toEqual([5, 14, 13])
    expect(h.recent.filter((p) => p.id === 5)).toHaveLength(1)
  })

  it('只保存展示需要的字段（不保存评价等大字段），刷新后恢复', async () => {
    useHistoryStore().addRecent(product(1))
    await nextTick()
    setActivePinia(createPinia())
    const restored = useHistoryStore().recent[0]
    expect(restored.id).toBe(1)
    expect(restored).not.toHaveProperty('reviews')
  })
})

describe('搜索历史', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('忽略大小写去重、空白不记录、最多 8 个', () => {
    const h = useHistoryStore()
    h.addKeyword('phone')
    h.addKeyword('  ')
    h.addKeyword('Laptop')
    h.addKeyword('PHONE')
    expect(h.keywords).toEqual(['PHONE', 'Laptop'])
    for (let i = 0; i < 10; i++) h.addKeyword(`k${i}`)
    expect(h.keywords).toHaveLength(8)
  })

  it('删除单个与清空', () => {
    const h = useHistoryStore()
    h.addKeyword('a')
    h.addKeyword('b')
    h.removeKeyword('a')
    expect(h.keywords).toEqual(['b'])
    h.clearKeywords()
    expect(h.keywords).toEqual([])
  })
})

describe('商品预览缓存与过渡标记', () => {
  it('记住预览数据，并且同一时刻只有一个商品是过渡主角', () => {
    rememberProduct(product(1))
    rememberProduct(product(2))
    expect(getPreview('1').title).toBe('P1')
    expect(heroName(2)).toBe(HERO_NAME)
    expect(heroName(1)).toBe('none')
    expect(getPreview(999)).toBeNull()
  })

  it('价格区间标签文字', () => {
    expect(priceRangeLabel(100, 500)).toBe('¥100 – ¥500')
    expect(priceRangeLabel(100, null)).toBe('¥100 以上')
    expect(priceRangeLabel(null, 50)).toBe('¥50 以下')
    expect(priceRangeLabel(null, null)).toBe('')
  })
})
