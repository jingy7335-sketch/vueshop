/**
 * 详情文字的中文映射：数据里出现过的每个取值都要有中文，没有映射的保留原文
 */
import { describe, it, expect } from 'vitest'
import products from '@/mock/products.json'
import {
  SHIPPING_MAP,
  WARRANTY_MAP,
  RETURN_POLICY_MAP,
  AVAILABILITY_MAP,
  TAG_MAP,
  localizeShipping,
  localizeTag,
  localizeAvailability,
} from '@/utils/productText'

const valuesOf = (field) => [...new Set(products.map((p) => p[field]))]

describe('详情文字中文映射', () => {
  it.each([
    ['shippingInformation', SHIPPING_MAP],
    ['warrantyInformation', WARRANTY_MAP],
    ['returnPolicy', RETURN_POLICY_MAP],
    ['availabilityStatus', AVAILABILITY_MAP],
  ])('%s 的每个取值都有中文', (field, map) => {
    for (const value of valuesOf(field)) expect(map[value], value).toBeTruthy()
  })

  it('全部 138 个标签都有中文', () => {
    const tags = [...new Set(products.flatMap((p) => p.tags))]
    expect(tags).toHaveLength(138)
    for (const tag of tags) expect(TAG_MAP[tag], tag).toBeTruthy()
  })

  it('翻译示例；没有映射的保留原文，空值返回空字符串', () => {
    expect(localizeShipping('Ships overnight')).toBe('隔夜发货')
    expect(localizeAvailability('Low Stock')).toBe('库存紧张')
    expect(localizeTag('office chairs')).toBe('办公椅')
    expect(localizeTag('brand new tag')).toBe('brand new tag')
    expect(localizeShipping(undefined)).toBe('')
  })
})
