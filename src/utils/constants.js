/**
 * 全局常量
 */

/**
 * 热门搜索词：搜索框下拉、无结果页推荐都使用（每个词都确实有结果）
 * 中文词按中文商品名 / 中文分类名匹配，英文词走 DummyJSON 的 /products/search
 */
export const HOT_KEYWORDS = ['手机', '笔记本', '香水', '手表', 'phone', 'laptop']

/** 最近浏览最多保存几件商品 */
export const MAX_RECENT = 12

/** 搜索历史最多保存几个关键词 */
export const MAX_KEYWORDS = 8

/** 购物车为空时访问结算页的提示 */
export const EMPTY_CART_MESSAGE = '购物车为空，先去挑选商品吧'
