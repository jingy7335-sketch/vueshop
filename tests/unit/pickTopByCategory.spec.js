/**
 * 首页"高分好物"选品：每个分类取评分最高的 1 件，再取评分最高的 6 件
 */
import { describe, it, expect } from 'vitest'
import { pickTopByCategory, compareByRatingThenPrice } from '@/utils/pickTopByCategory'
import { resolveMock, mockOptions } from '@/api/mockServer'
import { TOP_PICK_FIELDS, TOP_PICK_EXCLUDED_CATEGORIES } from '@/api/product'

let nextId = 1
const item = (category, rating, price) => ({
  id: nextId++,
  category,
  rating,
  price,
  title: `${category}-${rating}-${price}`,
})

// 全站评分最高的几件都挤在 groceries 和 beauty 里，直接取前 6 会出现重复分类
const sample = [
  item('groceries', 5, 0.99),
  item('groceries', 5, 2.49),
  item('groceries', 4.99, 1.99),
  item('beauty', 4.98, 9.99),
  item('beauty', 4.98, 19.99),
  item('laptops', 4.9, 1999),
  item('laptops', 4.2, 999),
  item('fragrances', 4.5, 49),
  item('furniture', 4.5, 899),
  item('smartphones', 4.7, 1299),
  item('tops', 3.9, 29),
  item('sunglasses', 3.2, 19),
]

describe('pickTopByCategory 高分好物选品', () => {
  it('数量为 6，且 6 件来自 6 个不同分类', () => {
    const picks = pickTopByCategory(sample)
    expect(picks).toHaveLength(6)
    expect(new Set(picks.map((p) => p.category)).size).toBe(6)
  })

  it('每个分类取评分最高的 1 件，结果按评分从高到低', () => {
    const picks = pickTopByCategory(sample)
    expect(picks.map((p) => p.category)).toEqual([
      'groceries',
      'beauty',
      'laptops',
      'smartphones',
      'furniture', // 4.5 分，价格 899 > fragrances 的 49
      'fragrances',
    ])
    const ratings = picks.map((p) => p.rating)
    expect(ratings).toEqual([...ratings].sort((a, b) => b - a))
  })

  it('同一分类评分相同时，取价格更高的那件', () => {
    const picks = pickTopByCategory(sample)
    expect(picks.find((p) => p.category === 'groceries').price).toBe(2.49)
    expect(picks.find((p) => p.category === 'beauty').price).toBe(19.99)
  })

  it('不同分类的代表评分相同时，价格高的排在前面', () => {
    const tie = [item('a', 4.5, 10), item('b', 4.5, 300), item('c', 4.5, 20)]
    expect(pickTopByCategory(tie, 3).map((p) => p.category)).toEqual(['b', 'c', 'a'])
    expect(compareByRatingThenPrice(tie[1], tie[0])).toBeLessThan(0)
  })

  it('分类不足 6 个时有几个返回几个；空数据返回空数组；不修改传入的数组', () => {
    const few = [item('x', 4, 1), item('y', 3, 1), item('x', 5, 1)]
    const copy = [...few]
    expect(pickTopByCategory(few)).toHaveLength(2)
    expect(few).toEqual(copy)
    expect(pickTopByCategory([])).toEqual([])
    expect(pickTopByCategory(undefined)).toEqual([])
  })

  it('excludeCategories 里的分类不参与挑选，由下一个分类的代表补上', () => {
    const picks = pickTopByCategory(sample, 6, { excludeCategories: ['groceries'] })
    expect(picks.map((p) => p.category)).toEqual([
      'beauty',
      'laptops',
      'smartphones',
      'furniture',
      'fragrances',
      'tops',
    ])
  })

  it('离线数据（mockServer 按同样参数返回全部商品）也能选出 6 个不同分类的代表', async () => {
    mockOptions.latency = 0
    const res = await resolveMock({
      method: 'get',
      url: '/products',
      params: { limit: 0, select: TOP_PICK_FIELDS },
    })
    expect(res.products).toHaveLength(194)
    expect(Object.keys(res.products[0]).sort()).toEqual(TOP_PICK_FIELDS.split(',').sort())

    const picks = pickTopByCategory(res.products, 6, {
      excludeCategories: TOP_PICK_EXCLUDED_CATEGORIES,
    })
    expect(picks).toHaveLength(6)
    expect(new Set(picks.map((p) => p.category)).size).toBe(6)
    expect(picks.some((p) => p.category === 'groceries')).toBe(false) // 不再出现饮用水 ¥0.99
    // 首页实际展示的 6 件：音箱、笔记本、手表、饭盒、女包、女鞋
    expect(picks.map((p) => p.id)).toEqual([99, 80, 95, 65, 173, 186])
    // 每件都是本分类里"评分最高、同分价格最高"的那件
    for (const pick of picks) {
      const sameCategory = res.products.filter((p) => p.category === pick.category)
      expect([...sameCategory].sort(compareByRatingThenPrice)[0].id).toBe(pick.id)
    }
  })
})
