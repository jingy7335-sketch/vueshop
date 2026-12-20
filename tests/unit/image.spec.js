/**
 * 商品图片地址：本站镜像优先（manifest.json），没有镜像才用 CDN，以及各自的备用地址
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { setActivePinia, createPinia } from 'pinia'
import {
  toLocalImageUrl,
  toLocalThumbnailUrl,
  resolveImageUrl,
  imageCandidates,
  isMirrored,
} from '@/utils/image'
import { useAppStore, DATA_MODES } from '@/stores/app'
import { resolveMock, mockOptions } from '@/api/mockServer'

const CDN = 'https://cdn.dummyjson.com/product-images/beauty/red-lipstick/thumbnail.webp'
const LOCAL = '/mock-images/product-images/beauty/red-lipstick/thumbnail.webp'
// 商品 14 有 3 张详情图，只镜像了前 2 张，第 3 张不在清单里
const CDN_3RD =
  'https://cdn.dummyjson.com/product-images/furniture/knoll-saarinen-executive-conference-chair/3.webp'
const LOCAL_THUMB_14 =
  '/mock-images/product-images/furniture/knoll-saarinen-executive-conference-chair/thumbnail.webp'

const manifest = JSON.parse(readFileSync('public/mock-images/manifest.json', 'utf8'))

describe('商品图片地址', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('镜像清单：路径与 CDN 目录结构一致，列出的文件都真实存在', () => {
    expect(manifest.origin).toBe('https://cdn.dummyjson.com/')
    expect(manifest.count).toBe(manifest.files.length)
    expect(manifest.files).toContain('product-images/beauty/red-lipstick/thumbnail.webp')
    expect(manifest.files).not.toContain(
      'product-images/furniture/knoll-saarinen-executive-conference-chair/3.webp',
    )
    for (const f of manifest.files) expect(existsSync(`public/mock-images/${f}`)).toBe(true)
  })

  it('CDN 地址换成 BASE_URL + mock-images + 原目录结构，非 CDN 地址原样返回', () => {
    expect(import.meta.env.BASE_URL).toBe('/')
    expect(toLocalImageUrl(CDN)).toBe(LOCAL)
    expect(toLocalImageUrl(LOCAL)).toBe(LOCAL)
    expect(toLocalImageUrl('')).toBe('')
  })

  it('清单里有的图片：在线模式也直接用本站地址，本站失败再试 CDN', () => {
    expect(isMirrored(CDN)).toBe(true)
    expect(resolveImageUrl(CDN)).toBe(LOCAL)
    expect(imageCandidates(CDN)).toEqual([LOCAL, CDN])
  })

  it('清单里没有的图片：先用 CDN，失败后改用同一商品的本站缩略图', () => {
    expect(isMirrored(CDN_3RD)).toBe(false)
    expect(toLocalThumbnailUrl(CDN_3RD)).toBe(LOCAL_THUMB_14)
    expect(imageCandidates(CDN_3RD)).toEqual([CDN_3RD, LOCAL_THUMB_14])
  })

  it('强制离线或降级为本地数据时完全不访问 CDN', () => {
    const app = useAppStore()
    app.setDataMode(DATA_MODES.OFFLINE)
    expect(imageCandidates(CDN)).toEqual([LOCAL])
    expect(imageCandidates(CDN_3RD)).toEqual([LOCAL_THUMB_14])

    app.setDataMode(DATA_MODES.AUTO)
    app.markDataSource('mock', '网络连接失败')
    expect(imageCandidates(CDN_3RD)).toEqual([LOCAL_THUMB_14])
    app.markDataSource('online')
    expect(imageCandidates(CDN_3RD)).toEqual([CDN_3RD, LOCAL_THUMB_14])
  })

  it('不是 CDN 的地址原样使用；空地址返回空', () => {
    expect(imageCandidates('https://example.com/a.png')).toEqual(['https://example.com/a.png'])
    expect(imageCandidates('')).toEqual([])
    expect(resolveImageUrl('')).toBe('')
  })

  it('离线数据的详情多图只返回已下载的前 2 张', async () => {
    mockOptions.latency = 0
    const p = await resolveMock({ method: 'get', url: '/products/14' }) // 原始数据有 3 张图
    expect(p.images).toHaveLength(2)
  })
})
