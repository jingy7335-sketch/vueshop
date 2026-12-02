import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { nextTick } from 'vue'
import { useFavoritesStore } from '@/stores/favorites'

const p1 = { id: 1, title: 'A', price: 1, thumbnail: '', category: 'beauty', rating: 4, stock: 3 }
const p2 = { id: 2, title: 'B', price: 2, thumbnail: '', category: 'beauty', rating: 4, stock: 3 }

describe('收藏夹 Store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('toggle 切换收藏状态', () => {
    const fav = useFavoritesStore()
    expect(fav.toggle(p1)).toBe(true)
    expect(fav.isFavorite(1)).toBe(true)
    expect(fav.toggle(p1)).toBe(false)
    expect(fav.isFavorite(1)).toBe(false)
  })

  it('重复收藏不会产生重复记录，按收藏时间倒序', () => {
    const fav = useFavoritesStore()
    fav.add(p1)
    fav.add(p1)
    fav.items[0].addedAt = 1000 // 让 p1 更早
    fav.add(p2)
    expect(fav.count).toBe(2)
    expect(fav.sortedItems.map((i) => i.id)).toEqual([2, 1])
  })

  it('持久化到 LocalStorage 并在刷新后恢复', async () => {
    useFavoritesStore().add(p1)
    await nextTick()
    setActivePinia(createPinia())
    expect(useFavoritesStore().isFavorite(1)).toBe(true)
  })
})
