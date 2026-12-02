/**
 * 商品相关接口 —— 每个函数对应一个 DummyJSON 接口
 * 页面和组合式函数只调用这里的函数，不直接拼 URL，
 * 以后换成真实后端，只需要改这个文件里的路径和参数。
 */
import request from './request'

/**
 * 列表页只需要这些字段，用 select 参数让服务器少返回 reviews、dimensions 等大字段，
 * 一页 12 件商品的响应体积能减少约 70%。（id 字段 DummyJSON 会自动返回）
 */
export const LIST_FIELDS = 'title,price,rating,category,thumbnail,stock,brand'

/** 去掉值为 undefined / null / '' 的参数，避免 URL 里出现 sortBy=undefined */
function cleanParams(params) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  )
}

/**
 * ① 商品分页列表  GET /products?limit=12&skip=0
 * @param {{limit?: number, skip?: number, sortBy?: string, order?: string}} options
 */
export function getProducts({ limit = 12, skip = 0, sortBy, order } = {}) {
  return request.get('/products', {
    params: cleanParams({ limit, skip, sortBy, order, select: LIST_FIELDS }),
  })
}

/**
 * ② 关键词搜索  GET /products/search?q=phone
 * limit=0 表示一次取回全部结果（DummyJSON 规则），方便在结果里按分类、价格二次筛选
 */
export function searchProducts(
  q,
  { limit = 0, skip = 0, sortBy, order, select = LIST_FIELDS, signal } = {},
) {
  return request.get('/products/search', {
    params: cleanParams({ q, limit, skip, sortBy, order, select }),
    signal,
  })
}

/** ③ 分类列表  GET /products/categories → [{ slug, name, url }] */
export function getCategories() {
  return request.get('/products/categories')
}

/**
 * ④ 按分类获取商品  GET /products/category/{slug}
 * 单个分类最多 30 件左右，默认 limit=0 一次取完
 */
export function getProductsByCategory(slug, { limit = 0, skip = 0, sortBy, order } = {}) {
  return request.get(`/products/category/${encodeURIComponent(slug)}`, {
    params: cleanParams({ limit, skip, sortBy, order, select: LIST_FIELDS }),
  })
}

/** ⑤ 商品详情  GET /products/{id} */
export function getProductDetail(id) {
  return request.get(`/products/${encodeURIComponent(id)}`)
}
