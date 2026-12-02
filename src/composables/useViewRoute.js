/**
 * useViewRoute —— 只属于"当前页面"的路由快照
 *
 * 为什么需要它？
 * 列表页用 <KeepAlive> 缓存后，离开页面时组件并没有被销毁，只是"停用"了。
 * 但 useRoute() 拿到的是全局路由，停用的组件里的 computed / watch 仍会跟着路由变化：
 * 例如首页选中了 ?cat=kitchen-accessories，点进商品详情后 cat 变成 undefined，
 * 首页会在后台把分类重置成"全部商品"并重新请求，返回时加载进度就丢了。
 *
 * 做法：记住组件创建时所属的路由名，只有当路由名仍然一致时才更新快照，
 * 页面里的 computed 都读这个快照，就不会被别的页面的路由"误触发"。
 */
import { shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'

function snapshot(route) {
  return {
    name: route.name,
    path: route.path,
    params: { ...route.params },
    query: { ...route.query },
  }
}

export function useViewRoute() {
  const route = useRoute()
  const ownName = route.name // 组件创建时的路由名，例如 'home'
  const viewRoute = shallowRef(snapshot(route))

  watch(
    () => route.fullPath,
    () => {
      if (route.name === ownName) viewRoute.value = snapshot(route)
    },
  )

  return viewRoute
}
