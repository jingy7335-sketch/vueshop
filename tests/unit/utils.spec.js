import { describe, it, expect } from 'vitest'
import { toCents, fromCents, formatPrice, formatRating, createOrderNo } from '@/utils/format'
import { getCategoryName } from '@/utils/categoryMap'
import { validateForm, checkoutRules } from '@/utils/validate'
import { filterByPrice, getSortParams, normalizeSort } from '@/utils/sort'

describe('金额格式化', () => {
  it('元与分互相转换，消除浮点误差', () => {
    expect(toCents(9.99)).toBe(999)
    expect(toCents(0.1 + 0.2)).toBe(30)
    expect(fromCents(6027)).toBe(60.27)
  })

  it('价格统一显示两位小数并带 ¥ 符号', () => {
    expect(formatPrice(9.9)).toBe('¥9.90')
    expect(formatPrice(36999.99)).toBe('¥36,999.99')
    expect(formatPrice('abc')).toBe('¥0.00')
  })

  it('评分保留一位小数，订单号格式正确', () => {
    expect(formatRating(4.56)).toBe('4.6')
    expect(createOrderNo(209, new Date(2026, 11, 2, 14, 30, 5))).toBe('VS20261202143005209')
  })
})

describe('分类中文名', () => {
  it('有映射显示中文，没有映射回退为英文', () => {
    expect(getCategoryName('smartphones')).toBe('智能手机')
    expect(getCategoryName('new-category', 'New Category')).toBe('New Category')
    expect(getCategoryName('home-office')).toBe('Home Office')
  })
})

describe('排序与价格筛选', () => {
  it('排序选项转换为接口参数，非法值回退为默认', () => {
    expect(getSortParams('price-asc')).toEqual({ sortBy: 'price', order: 'asc' })
    expect(getSortParams('default')).toEqual({})
    expect(normalizeSort('hack')).toBe('default')
  })

  it('价格区间过滤（空值表示不限）', () => {
    const list = [{ price: 5 }, { price: 50 }, { price: 500 }]
    expect(filterByPrice(list, 10, 100)).toEqual([{ price: 50 }])
    expect(filterByPrice(list, '', 50)).toHaveLength(2)
    expect(filterByPrice(list, 100, null)).toEqual([{ price: 500 }])
  })
})

describe('结算表单校验', () => {
  it('手机号必须是 11 位有效号码', () => {
    expect(checkoutRules.phone('')).toBe('请填写手机号码')
    expect(checkoutRules.phone('1234567890')).toBe('请输入 11 位有效手机号')
    expect(checkoutRules.phone('13800138000')).toBe('')
  })

  it('整体校验返回所有错误字段', () => {
    const { valid, errors } = validateForm({
      name: '张',
      phone: '138',
      region: '',
      address: '路',
      remark: '',
    })
    expect(valid).toBe(false)
    expect(Object.keys(errors).sort()).toEqual(['address', 'name', 'phone', 'region'])
    expect(
      validateForm({
        name: '张三',
        phone: '13800138000',
        region: '广东 广州',
        address: '仑头路 21 号',
        remark: '',
      }).valid,
    ).toBe(true)
  })
})
