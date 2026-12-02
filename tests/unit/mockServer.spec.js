/**
 * 离线兜底：本地模拟接口的返回格式要与 DummyJSON 一致
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { resolveMock, mockAdapter, mockOptions } from '@/api/mockServer'

const get = (url, params) => resolveMock({ method: 'get', url, params })

describe('mockServer 本地模拟接口', () => {
  beforeAll(() => {
    mockOptions.latency = 0
  })

  it('GET /products 分页：limit=12&skip=12 返回第 2 页', async () => {
    const res = await get('/products', { limit: 12, skip: 12 })
    expect(res.total).toBe(194)
    expect(res.skip).toBe(12)
    expect(res.products).toHaveLength(12)
    expect(res.products[0].id).toBe(13)
  })

  it('GET /products 支持 sortBy/order 与 select', async () => {
    const res = await get('/products', {
      limit: 3,
      sortBy: 'price',
      order: 'desc',
      select: 'title,price',
    })
    const prices = res.products.map((p) => p.price)
    expect(prices).toEqual([...prices].sort((a, b) => b - a))
    expect(Object.keys(res.products[0]).sort()).toEqual(['id', 'price', 'title'])
  })

  it('GET /products/search?q=phone 与线上结果数量一致（23 条）', async () => {
    const res = await get('/products/search', { q: 'phone', limit: 0 })
    expect(res.total).toBe(23)
  })

  it('GET /products/categories 返回 {slug, name, url} 对象数组', async () => {
    const res = await get('/products/categories')
    expect(res).toHaveLength(24)
    expect(res[0]).toHaveProperty('slug')
    expect(res[0]).toHaveProperty('name')
  })

  it('GET /products/category/smartphones 返回该分类商品', async () => {
    const res = await get('/products/category/smartphones', { limit: 0 })
    expect(res.total).toBe(16)
    expect(res.products.every((p) => p.category === 'smartphones')).toBe(true)
  })

  it('GET /products/{id}：存在返回详情，不存在抛出 404', async () => {
    expect((await get('/products/1')).title).toBe('Essence Mascara Lash Princess')
    await expect(get('/products/99999')).rejects.toMatchObject({ response: { status: 404 } })
  })

  it('POST /carts/add 按"分"计算金额并返回 201', async () => {
    const res = await mockAdapter({
      method: 'post',
      url: '/carts/add',
      data: JSON.stringify({ userId: 1, products: [{ id: 1, quantity: 3 }] }),
    })
    expect(res.status).toBe(201)
    expect(res.data.total).toBe(29.97)
    expect(res.data.totalQuantity).toBe(3)
  })
})
