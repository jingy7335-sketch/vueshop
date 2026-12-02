/**
 * 结算页收货信息校验规则
 * 每个校验函数返回错误文字；返回空字符串表示通过。
 */
export const PHONE_REG = /^1[3-9]\d{9}$/

export const checkoutRules = {
  name(value) {
    const v = String(value || '').trim()
    if (!v) return '请填写收货人姓名'
    if (v.length < 2 || v.length > 20) return '姓名长度应为 2–20 个字符'
    return ''
  },
  phone(value) {
    const v = String(value || '').trim()
    if (!v) return '请填写手机号码'
    if (!PHONE_REG.test(v)) return '请输入 11 位有效手机号'
    return ''
  },
  region(value) {
    return String(value || '').trim() ? '' : '请填写所在地区'
  },
  address(value) {
    const v = String(value || '').trim()
    if (!v) return '请填写详细地址'
    if (v.length < 5) return '详细地址至少 5 个字'
    return ''
  },
  remark(value) {
    return String(value || '').length > 100 ? '备注最多 100 个字' : ''
  },
}

/** 校验整个表单，返回 { valid, errors } */
export function validateForm(form, rules = checkoutRules) {
  const errors = {}
  for (const field of Object.keys(rules)) {
    const message = rules[field](form[field])
    if (message) errors[field] = message
  }
  return { valid: Object.keys(errors).length === 0, errors }
}
