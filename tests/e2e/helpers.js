/** 端到端测试公用工具 */
/** 主商品列表的卡片（不含首页"高分好物"、"最近浏览"里的紧凑卡片） */
export const cards = (page) => page.locator('.product-card:not(.is-compact)')

/** 读取页面上所有商品卡片的价格（数字数组） */
export async function cardPrices(page) {
  const texts = await page.locator('.product-card .price-text').allInnerTexts()
  return texts.map((t) => Number(t.replace(/[^\d.]/g, '')))
}

/** 在页面加载前写入 LocalStorage（例如预置购物车、切换数据源模式） */
export async function seedStorage(page, entries) {
  await page.addInitScript((data) => {
    if (sessionStorage.getItem('__seeded')) return // 只在第一次加载时写入，刷新时不覆盖
    for (const [k, v] of Object.entries(data)) localStorage.setItem(k, JSON.stringify(v))
    sessionStorage.setItem('__seeded', '1')
  }, entries)
}

// 故意保留英文标题：模拟改成中文名之前保存的旧数据，读取时应自动换成中文名
export const sampleCart = [
  {
    id: 1,
    title: 'Essence Mascara Lash Princess',
    price: 9.99,
    thumbnail:
      'https://cdn.dummyjson.com/product-images/beauty/essence-mascara-lash-princess/thumbnail.webp',
    category: 'beauty',
    stock: 99,
    quantity: 2,
  },
  {
    id: 6,
    title: 'Calvin Klein CK One',
    price: 49.99,
    thumbnail:
      'https://cdn.dummyjson.com/product-images/fragrances/calvin-klein-ck-one/thumbnail.webp',
    category: 'fragrances',
    stock: 29,
    quantity: 1,
  },
]

export const toast = (page) => page.locator('.el-message').last()
