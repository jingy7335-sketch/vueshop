/**
 * 路由切换动画：View Transitions API（Chrome / Edge 111+ 支持）
 *
 * 原理：document.startViewTransition(callback)
 *   1) 浏览器先给当前页面拍一张"快照"；
 *   2) 执行 callback 更新 DOM（这里就是让路由切换到新页面）；
 *   3) 再给新页面拍快照，在两张快照之间做动画。
 *   页面里 view-transition-name 相同的两个元素（卡片小图 / 详情大图）会被当成"同一个元素"，
 *   自动从旧位置、旧尺寸平滑过渡到新位置、新尺寸。
 *
 * 和 Vue Router 配合：在 beforeResolve 守卫里开始过渡，等路由切换完成、新页面渲染好之后再结束。
 * 不支持该 API 的浏览器、或用户开启了"减少动态效果"时，不启用，继续使用 Vue 的淡入淡出。
 */
import { nextTick } from 'vue'

export const viewTransitionEnabled =
  typeof document !== 'undefined' &&
  typeof document.startViewTransition === 'function' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** 等待当前所有微任务（包括 Vue Router 的滚动处理）执行完 */
const flushMacrotask = () => new Promise((resolve) => setTimeout(resolve, 0))

export function installViewTransition(router) {
  if (!viewTransitionEnabled) return

  let finishPending = null

  router.beforeResolve(async (to, from) => {
    // 首次打开页面、只修改查询参数（翻页 / 排序 / 切换分类标签）时不做整页过渡
    if (!from.matched.length || to.path === from.path) return
    // 先让 Vue 把"被点击的卡片"打上 view-transition-name，再拍旧页面的快照
    await nextTick()

    await new Promise((resolveGuard) => {
      const transition = document.startViewTransition(
        () =>
          new Promise((done) => {
            // 保险：无论如何 1 秒内结束，防止页面一直停在旧快照上
            const timer = setTimeout(done, 1000)
            finishPending = () => {
              clearTimeout(timer)
              done()
            }
            resolveGuard() // 旧快照已拍好，放行路由切换
          }),
      )
      // 动画被跳过（例如快速连续点击）时 Promise 会 reject，这里吞掉，避免控制台报错
      transition.ready.catch(() => {})
      transition.finished.catch(() => {})
      transition.updateCallbackDone.catch(() => {})
    })
  })

  router.afterEach(async () => {
    const finish = finishPending
    finishPending = null
    if (!finish) return
    await nextTick() // 新页面组件渲染完成
    await flushMacrotask() // 路由的滚动位置也设置好了
    finish() // 通知浏览器：可以拍新页面的快照并开始动画了
  })
}
