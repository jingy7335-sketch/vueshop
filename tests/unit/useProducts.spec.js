/**
 * useProducts 组合式函数测试：分页参数换算、加载更多、竞态处理、失败重试
 */
import { describe, it, expect, vi } from 'vitest'
import { useProducts } from '@/composables/useProducts'

const page = (ids, total) => ({ products: ids.map((id) => ({ id })), total })

describe('useProducts', () => {
  it('第 n 页的 skip = (n - 1) × pageSize', async () => {
    const fetcher = vi.fn().mockResolvedValue(page([25, 26], 50))
    const list = useProducts(fetcher, { pageSize: 12 })
    await list.load(3)
    expect(fetcher).toHaveBeenCalledWith({ limit: 12, skip: 24 })
    expect(list.page.value).toBe(3)
    expect(list.totalPages.value).toBe(5)
  })

  it('加载更多：新数据追加到末尾，取完后 hasMore 为 false', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(page([1, 2], 3))
      .mockResolvedValueOnce(page([3], 3))
    const list = useProducts(fetcher, { pageSize: 2 })
    await list.load(1)
    expect(list.hasMore.value).toBe(true)
    await list.loadMore()
    expect(fetcher).toHaveBeenLastCalledWith({ limit: 2, skip: 2 })
    expect(list.products.value.map((p) => p.id)).toEqual([1, 2, 3])
    expect(list.hasMore.value).toBe(false)
  })

  it('竞态：先发出但后返回的旧请求结果会被丢弃', async () => {
    let resolveSlow
    const slow = new Promise((r) => (resolveSlow = r))
    const fetcher = vi
      .fn()
      .mockReturnValueOnce(slow)
      .mockResolvedValueOnce(page([99], 1))
    const list = useProducts(fetcher)
    const first = list.load(1) // 慢请求（例如切换前的分类）
    await list.load(1) // 快请求（切换后的分类）
    resolveSlow(page([1], 1))
    await first
    expect(list.products.value.map((p) => p.id)).toEqual([99])
  })

  it('失败时记录 error 并清空列表，retry 重新请求成功', async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error('网络连接失败'))
      .mockResolvedValueOnce(page([1], 1))
    const list = useProducts(fetcher)
    await list.load(1)
    expect(list.error.value.message).toBe('网络连接失败')
    expect(list.loading.value).toBe(false)
    await list.retry()
    expect(list.error.value).toBeNull()
    expect(list.products.value).toHaveLength(1)
  })
})
