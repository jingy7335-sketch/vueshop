/**
 * 第三轮优化：高分好物按分类选品后的标题显示；图片优先使用本站镜像
 */
import { test, expect } from '@playwright/test'
import { cards } from './helpers'

/** 选择器内的图片都已加载成功 */
async function expectImagesLoaded(locator) {
  await expect(locator.first()).toBeVisible()
  await expect
    .poll(() =>
      locator.evaluateAll((list) => list.every((img) => img.complete && img.naturalWidth > 0)),
    )
    .toBe(true)
}

test.describe('第三轮 高分好物', () => {
  test('TC67 高分好物标题最多 2 行、超出显示省略号，悬停提示显示全名', async ({ page }) => {
    await page.goto('/')
    const section = page.getByTestId('top-rated')
    await expect(section.locator('.product-card.is-compact')).toHaveCount(6)
    const titles = section.locator('.title')
    // 每个标题：限制 2 行，实际高度不超过 2 行
    const info = await titles.evaluateAll((list) =>
      list.map((el) => {
        const cs = getComputedStyle(el)
        return {
          clamp: cs.webkitLineClamp,
          lines: Math.round(el.clientHeight / parseFloat(cs.lineHeight)),
          title: el.getAttribute('title'),
          text: el.textContent.trim(),
        }
      }),
    )
    for (const t of info) {
      expect(t.clamp).toBe('2')
      expect(t.lines).toBeLessThanOrEqual(2)
      expect(t.title).toContain(t.text) // title 属性是完整名称（中文名 + 英文原名）
    }
    // 整张卡片被链接覆盖，悬停时鼠标在链接上，所以链接上也要有同样的 title
    const first = section.locator('.product-card.is-compact').first()
    await expect(first.locator('.card-link')).toHaveAttribute('title', info[0].title)
  })
})

test.describe('第三轮 图片镜像', () => {
  test('TC68 在线模式：首页卡片图片全部来自本站镜像，不请求 CDN', async ({ page }) => {
    const cdnRequests = []
    page.on('request', (r) => {
      if (r.url().includes('cdn.dummyjson.com')) cdnRequests.push(r.url())
    })
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    await expect(page.locator('.offline-badge')).toHaveCount(0) // 数据来自线上接口
    const imgs = page.locator('.product-card .thumb img')
    await expectImagesLoaded(imgs)
    const srcs = await imgs.evaluateAll((list) => list.map((img) => img.currentSrc))
    for (const src of srcs) expect(src).toContain('/mock-images/product-images/')
    expect(cdnRequests).toEqual([])
  })

  test('TC69 详情页第 3 张图没有镜像：先用 CDN，CDN 失败时回退到本站缩略图', async ({ page }) => {
    const cdnRequests = []
    await page.route(/cdn\.dummyjson\.com/, (route) => {
      cdnRequests.push(route.request().url())
      return route.abort('failed')
    })
    await page.goto('/#/product/14') // 在线数据有 3 张详情图，只镜像了前 2 张
    const thumbs = page.locator('.thumbs .thumb-btn')
    await expect(thumbs).toHaveCount(3)
    const third = thumbs.nth(2).locator('img')
    await expect
      .poll(() => third.evaluate((img) => img.complete && img.naturalWidth > 0 && img.currentSrc))
      .toContain(
        '/mock-images/product-images/furniture/knoll-saarinen-executive-conference-chair/thumbnail.webp',
      )
    await expect(page.locator('.product-image.is-error')).toHaveCount(0)
    // 只请求过没有镜像的那张图
    expect(cdnRequests.length).toBeGreaterThan(0)
    for (const url of cdnRequests)
      expect(url).toMatch(/knoll-saarinen-executive-conference-chair\/3\.webp$/)
  })
})
