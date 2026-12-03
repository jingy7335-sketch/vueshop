/**
 * useSpotlight —— 鼠标聚光
 *
 * 鼠标在商品网格上移动时，计算鼠标相对"每一张卡片"左上角的位置，
 * 写进卡片的 CSS 变量 --spot-x / --spot-y；卡片再用 radial-gradient 在这个位置画一圈光，
 * 于是光晕会跟着鼠标走，而且靠近鼠标的相邻卡片边框也会被"照亮"一部分。
 *
 * 性能：pointermove 一秒可能触发上百次，这里用 requestAnimationFrame 把同一帧内的多次移动合并成一次计算。
 * 触屏设备没有"悬停"，只处理鼠标（pointerType === 'mouse'）。
 */
import { onBeforeUnmount } from 'vue'

export function useSpotlight(containerRef, selector = '.product-card') {
  let frame = 0
  let point = null

  function update() {
    frame = 0
    const container = containerRef.value
    if (!container || !point) return
    for (const card of container.querySelectorAll(selector)) {
      const rect = card.getBoundingClientRect()
      card.style.setProperty('--spot-x', `${point.x - rect.left}px`)
      card.style.setProperty('--spot-y', `${point.y - rect.top}px`)
    }
  }

  function onPointerMove(event) {
    if (event.pointerType !== 'mouse') return
    point = { x: event.clientX, y: event.clientY }
    if (!frame) frame = requestAnimationFrame(update)
  }

  onBeforeUnmount(() => cancelAnimationFrame(frame))

  return { onPointerMove }
}
