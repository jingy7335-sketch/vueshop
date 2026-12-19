/**
 * 离线图片：CDN 地址 → 本地地址，以及何时使用本地图片
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { toLocalImageUrl, resolveImageUrl } from '@/utils/image'
import { useAppStore, DATA_MODES } from '@/stores/app'
import { resolveMock, mockOptions } from '@/api/mockServer'

const CDN = 'https://cdn.dummyjson.com/product-images/beauty/red-lipstick/thumbnail.webp'
const LOCAL = '/mock-images/product-images/beauty/red-lipstick/thumbnail.webp'

describe('离线图片地址', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('CDN 地址换成 BASE_URL + mock-images + 原目录结构，非 CDN 地址原样返回', () => {
    expect(import.meta.env.BASE_URL).toBe('/')
    expect(toLocalImageUrl(CDN)).toBe(LOCAL)
    expect(toLocalImageUrl(LOCAL)).toBe(LOCAL)
    expect(toLocalImageUrl('')).toBe('')
  })

  it('在线时用 CDN；强制离线时用本地', () => {
    const app = useAppStore()
    expect(resolveImageUrl(CDN)).toBe(CDN)
    app.setDataMode(DATA_MODES.OFFLINE)
    expect(resolveImageUrl(CDN)).toBe(LOCAL)
  })

  it('自动模式下接口失败、数据降级为本地后，图片也改用本地', () => {
    const app = useAppStore()
    app.markDataSource('mock', '网络连接失败')
    expect(resolveImageUrl(CDN)).toBe(LOCAL)
    app.markDataSource('online')
    expect(resolveImageUrl(CDN)).toBe(CDN)
  })

  it('离线数据的详情多图只返回已下载的前 2 张', async () => {
    mockOptions.latency = 0
    const p = await resolveMock({ method: 'get', url: '/products/14' }) // 原始数据有 3 张图
    expect(p.images).toHaveLength(2)
  })
})
