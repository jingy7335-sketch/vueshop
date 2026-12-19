/**
 * 路由配置
 *
 * - 使用 Hash 模式（createWebHashHistory）：URL 形如 /vueshop/#/product/1。
 *   GitHub Pages 是纯静态托管，没法配置"所有路径都返回 index.html"，
 *   如果用 History 模式，刷新 /vueshop/product/1 会直接 404；Hash 模式下 # 后面的部分不会发给服务器，刷新不会 404。
 * - 所有页面组件都用 () => import() 懒加载：打包时每个页面单独一个 JS 文件，首屏只加载首页需要的代码。
 */
import { createRouter, createWebHashHistory } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { getCategoryName } from '@/utils/categoryMap'
import { toast } from '@/utils/feedback'
import { EMPTY_CART_MESSAGE } from '@/utils/constants'
import { installViewTransition, viewTransitionEnabled } from './viewTransition'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: { title: '首页' },
  },
  {
    path: '/products',
    name: 'products',
    component: () => import('@/views/ProductListView.vue'),
    meta: { title: '全部商品' },
  },
  {
    // "分类浏览"入口默认打开智能手机分类
    path: '/category',
    redirect: '/category/smartphones',
  },
  {
    path: '/category/:slug',
    name: 'category',
    component: () => import('@/views/CategoryView.vue'),
    meta: { title: (route) => `${getCategoryName(route.params.slug)} - 分类浏览` },
  },
  {
    path: '/search',
    name: 'search',
    component: () => import('@/views/SearchView.vue'),
    meta: { title: (route) => (route.query.q ? `搜索：${route.query.q}` : '搜索') },
  },
  {
    // (\\d+) 限制 id 只能是数字，/product/abc 会落到 404 页面
    path: '/product/:id(\\d+)',
    name: 'product',
    component: () => import('@/views/ProductDetailView.vue'),
    meta: { title: '商品详情' },
  },
  {
    path: '/cart',
    name: 'cart',
    component: () => import('@/views/CartView.vue'),
    meta: { title: '购物车' },
  },
  {
    path: '/favorites',
    name: 'favorites',
    component: () => import('@/views/FavoritesView.vue'),
    meta: { title: '我的收藏' },
  },
  {
    path: '/checkout',
    name: 'checkout',
    component: () => import('@/views/CheckoutView.vue'),
    meta: { title: '确认订单' },
    /**
     * 路由独享守卫：购物车为空时不允许进入结算页，跳转到购物车并提示。
     * 为什么用路由守卫而不是在页面里判断：守卫在页面渲染之前就做出决定，
     * 不会先闪一下结算页再跳走，空购物车时也不用下载结算页的代码。
     * （刚提交完订单时购物车已经清空，但此时用户已经在结算页里，不会再次触发这个守卫；
     *   在成功页上再次打开 /checkout 的情况由 CheckoutView 里的 onBeforeRouteUpdate 处理）
     */
    beforeEnter: () => {
      const cart = useCartStore()
      if (cart.isEmpty) {
        toast.warning(EMPTY_CART_MESSAGE)
        return { name: 'cart' }
      }
    },
  },
  {
    // 兜底路由：以上都匹配不到时显示 404
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: '页面不存在' },
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  /**
   * 滚动行为：
   * - 浏览器前进/后退：恢复到之前的位置（使用 Vue 淡入淡出时，等动画结束后再恢复）
   * - 进入新页面：滚动到顶部
   * - 同一页面只改了查询参数（如切换分类标签）：保持当前位置
   */
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      if (viewTransitionEnabled) return savedPosition
      return new Promise((resolve) => setTimeout(() => resolve(savedPosition), 260))
    }
    if (to.path === from.path) return false
    return { top: 0 }
  },
})

installViewTransition(router)

/** 每次路由切换后更新浏览器标签页标题 */
router.afterEach((to) => {
  const { title } = to.meta
  const text = typeof title === 'function' ? title(to) : title
  document.title = text ? `${text} - VueShop` : 'VueShop'
})

export default router
