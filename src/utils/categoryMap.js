/**
 * 分类中文名映射表
 * DummyJSON 的分类 slug 都是英文（如 smartphones），页面上显示中文更友好。
 * 没有收录的分类（接口以后新增的）会回退显示接口返回的英文名，保证不会显示空白。
 */
export const CATEGORY_NAME_MAP = {
  beauty: '美妆',
  fragrances: '香水',
  furniture: '家具',
  groceries: '生鲜食品',
  'home-decoration': '家居装饰',
  'kitchen-accessories': '厨房用品',
  laptops: '笔记本电脑',
  'mens-shirts': '男士衬衫',
  'mens-shoes': '男鞋',
  'mens-watches': '男士手表',
  'mobile-accessories': '手机配件',
  motorcycle: '摩托车',
  'skin-care': '护肤',
  smartphones: '智能手机',
  'sports-accessories': '运动用品',
  sunglasses: '太阳镜',
  tablets: '平板电脑',
  tops: '女士上衣',
  vehicle: '汽车',
  'womens-bags': '女士箱包',
  'womens-dresses': '连衣裙',
  'womens-jewellery': '珠宝首饰',
  'womens-shoes': '女鞋',
  'womens-watches': '女士手表',
}

/** 把 "home-decoration" 变成 "Home Decoration"，作为没有映射时的兜底 */
function prettifySlug(slug) {
  return String(slug)
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

/**
 * 获取分类显示名
 * @param {string} slug 分类标识，如 "smartphones"
 * @param {string} [fallbackName] 接口返回的英文名，没有中文映射时使用
 */
export function getCategoryName(slug, fallbackName) {
  if (!slug) return ''
  return CATEGORY_NAME_MAP[slug] || fallbackName || prettifySlug(slug)
}
