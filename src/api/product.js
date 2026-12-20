/**
 * 商品相关接口 —— 每个函数对应一个 DummyJSON 接口
 * 页面和组合式函数只调用这里的函数，不直接拼 URL，
 * 以后换成真实后端，只需要改这个文件里的路径和参数。
 *
 * 所有返回的商品都会经过 localizeProduct：title 换成中文名，英文原名保存在 titleEn。
 * 在这一层统一转换，页面、购物车、收藏夹拿到的就都是中文名，不需要各自处理。
 */
import request from './request'
import { localizeProduct, isChineseKeyword, matchChineseKeyword } from '@/utils/productNames'
import { pickTopByCategory } from '@/utils/pickTopByCategory'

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

/** 列表类接口的返回 { products, total, ... }：把每件商品换成中文名 */
function localizeList(res) {
  return { ...res, products: (res?.products || []).map(localizeProduct) }
}

/**
 * ① 商品分页列表  GET /products?limit=12&skip=0
 * @param {{limit?: number, skip?: number, sortBy?: string, order?: string}} options
 */
export function getProducts({ limit = 12, skip = 0, sortBy, order } = {}) {
  return request
    .get('/products', {
      params: cleanParams({ limit, skip, sortBy, order, select: LIST_FIELDS }),
    })
    .then(localizeList)
}

/**
 * 中文关键词搜索用的"全部商品"缓存（按排序方式分别缓存）
 * 194 件商品只取列表需要的字段，约 30KB；同一种排序只请求一次，之后的中文搜索直接用缓存
 */
const allProductsCache = new Map()

function getAllProducts(sortBy, order) {
  const key = `${sortBy || ''}|${order || ''}`
  if (!allProductsCache.has(key)) {
    const promise = getProducts({ limit: 0, sortBy, order }).catch((error) => {
      allProductsCache.delete(key) // 失败了不缓存，下次重新请求
      throw error
    })
    allProductsCache.set(key, promise)
  }
  return allProductsCache.get(key)
}

/**
 * 中文关键词搜索
 * DummyJSON 的 /products/search 只能搜英文标题和描述，搜"手机"永远是 0 条。
 * 所以中文关键词改为：取全部商品（GET /products?limit=0），在客户端按中文名、中文分类名过滤，
 * 再按 limit / skip 切出需要的部分，返回格式和 /products/search 完全一样。
 */
async function searchByChineseName(q, { limit, skip, sortBy, order }) {
  const all = await getAllProducts(sortBy, order)
  const matched = all.products.filter((p) => matchChineseKeyword(p, q))
  const page = matched.slice(skip, limit === 0 ? undefined : skip + limit)
  return { products: page, total: matched.length, skip, limit: page.length }
}

/**
 * ② 关键词搜索  GET /products/search?q=phone
 * limit=0 表示一次取回全部结果（DummyJSON 规则），方便在结果里按分类、价格二次筛选
 * 关键词含中文时走 searchByChineseName（见上）
 */
export function searchProducts(
  q,
  { limit = 0, skip = 0, sortBy, order, select = LIST_FIELDS, signal } = {},
) {
  if (isChineseKeyword(q)) return searchByChineseName(q, { limit, skip, sortBy, order })
  return request
    .get('/products/search', {
      params: cleanParams({ q, limit, skip, sortBy, order, select }),
      signal,
    })
    .then(localizeList)
}

/** 首页"高分好物"只需要这几个字段 */
export const TOP_PICK_FIELDS = 'id,title,price,rating,thumbnail,category,stock'

/**
 * 高分好物不参与挑选的分类：生鲜食品（groceries）评分最高的几件是饮用水 ¥0.99、桑葚、猕猴桃，
 * 单价很低，放在首页推荐位上不合适
 */
export const TOP_PICK_EXCLUDED_CATEGORIES = ['groceries']

/**
 * 高分好物  GET /products?limit=0&select=id,title,price,rating,thumbnail,category,stock
 * 一次取回全部 194 件商品的精简字段（约 40KB），在前端按分类挑出评分最高的 count 件
 * （规则见 utils/pickTopByCategory.js，排除 TOP_PICK_EXCLUDED_CATEGORIES）。
 * 离线模式下 mockServer 按同样的参数返回本地数据，结果一致。
 * 返回 { products, total }：total 是全部商品数，首页横幅用它显示"在售商品"数量
 */
export function getTopRatedByCategory(count = 6) {
  return request
    .get('/products', { params: { limit: 0, select: TOP_PICK_FIELDS } })
    .then(localizeList)
    .then((res) => ({
      products: pickTopByCategory(res.products, count, {
        excludeCategories: TOP_PICK_EXCLUDED_CATEGORIES,
      }),
      total: res.total,
    }))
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
  return request
    .get(`/products/category/${encodeURIComponent(slug)}`, {
      params: cleanParams({ limit, skip, sortBy, order, select: LIST_FIELDS }),
    })
    .then(localizeList)
}

/** ⑤ 商品详情  GET /products/{id} */
export function getProductDetail(id) {
  return request.get(`/products/${encodeURIComponent(id)}`).then(localizeProduct)
}
