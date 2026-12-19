/**
 * 商品中文名映射与中文关键词搜索
 */
import { describe, it, expect } from 'vitest'
import products from '@/mock/products.json'
import {
  PRODUCT_NAME_MAP,
  getProductName,
  localizeProduct,
  isChineseKeyword,
  matchChineseKeyword,
} from '@/utils/productNames'
import { HOT_KEYWORDS } from '@/utils/constants'

const localized = products.map(localizeProduct)
const search = (kw) => localized.filter((p) => matchChineseKeyword(p, kw))

describe('商品中文名', () => {
  it('194 件商品全部有中文名，且没有重复', () => {
    expect(products).toHaveLength(194)
    for (const p of products) {
      const zh = PRODUCT_NAME_MAP[p.id]
      expect(zh, `id ${p.id} ${p.title}`).toBeTruthy()
      expect(zh).not.toBe(p.title)
    }
    const names = Object.values(PRODUCT_NAME_MAP)
    expect(new Set(names).size).toBe(names.length)
  })

  it('localizeProduct：title 换成中文名，英文原名保存在 titleEn，重复调用不会出错', () => {
    const p = localizeProduct({ id: 6, title: 'Calvin Klein CK One', price: 49.99 })
    expect(p).toMatchObject({ title: 'Calvin Klein CK One 香水', titleEn: 'Calvin Klein CK One' })
    expect(localizeProduct(p)).toBe(p)
  })

  it('没有收录的商品保留英文原名', () => {
    const p = { id: 9999, title: 'New Product' }
    expect(localizeProduct(p)).toBe(p)
    expect(getProductName(9999, 'New Product')).toBe('New Product')
  })
})

describe('中文关键词搜索', () => {
  it('识别中文关键词', () => {
    expect(isChineseKeyword('手机')).toBe(true)
    expect(isChineseKeyword('iPhone 手机')).toBe(true)
    expect(isChineseKeyword('phone')).toBe(false)
  })

  it('"手机"按中文分类名命中智能手机和手机配件（共 30 件）', () => {
    const result = search('手机')
    expect(result).toHaveLength(30)
    expect(new Set(result.map((p) => p.category))).toEqual(
      new Set(['smartphones', 'mobile-accessories']),
    )
  })

  it('按中文商品名命中，忽略英文大小写', () => {
    expect(search('香奈儿').map((p) => p.id)).toEqual([7])
    expect(search('iphone').length).toBeGreaterThan(0)
  })

  it('热门搜索词里的中文词都有结果', () => {
    for (const word of HOT_KEYWORDS.filter(isChineseKeyword)) {
      expect(search(word).length, word).toBeGreaterThan(0)
    }
  })
})
