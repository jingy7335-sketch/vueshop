/**
 * 首页"高分好物"的选品规则（纯函数：不依赖 Vue、Pinia 和接口，方便单元测试）
 *
 * 直接取全站评分最高的 6 件，结果会挤在少数几个分类里（例如饮用水、桑葚、猕猴桃都是"生鲜食品"）。
 * 改为：
 *   1. 按 category 分组，每个分类选出 1 件代表：评分高的优先，评分相同时选价格高的；
 *   2. 把各分类的代表按同样的规则排序，取前 count 件。
 * 每个分类最多出 1 件，所以选出的 count 件一定来自 count 个不同的分类。
 * 可以用 excludeCategories 排除不适合展示的分类（首页排除了"生鲜食品"，见 api/product.js）。
 */

/**
 * 排序规则：评分从高到低 → 评分相同按价格从高到低 → 再相同按 id 从小到大（保证结果稳定）
 * 返回负数表示 a 排在 b 前面
 */
export function compareByRatingThenPrice(a, b) {
  return (
    (Number(b.rating) || 0) - (Number(a.rating) || 0) ||
    (Number(b.price) || 0) - (Number(a.price) || 0) ||
    a.id - b.id
  )
}

/**
 * @param {Array<{id:number, category:string, rating:number, price:number}>} products 全部商品
 * @param {number} count 要选出的件数，默认 6
 * @param {{excludeCategories?: string[]}} options excludeCategories：不参与挑选的分类 slug
 * @returns 新数组，按评分从高到低排列；分类数不足 count 时有几个分类就返回几件。不修改传入的数组
 */
export function pickTopByCategory(products, count = 6, { excludeCategories = [] } = {}) {
  const excluded = new Set(excludeCategories)
  const bestOfCategory = new Map()
  for (const product of products || []) {
    if (!product?.category || excluded.has(product.category)) continue
    const current = bestOfCategory.get(product.category)
    if (!current || compareByRatingThenPrice(product, current) < 0) {
      bestOfCategory.set(product.category, product)
    }
  }
  return [...bestOfCategory.values()].sort(compareByRatingThenPrice).slice(0, count)
}
