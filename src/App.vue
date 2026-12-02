<script setup>
/**
 * 根组件：顶栏 + 路由出口 + 页脚，以及全局浮层（离线提示、回到顶部）
 */
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import OfflineBadge from '@/components/OfflineBadge.vue'
import BackToTop from '@/components/BackToTop.vue'

/**
 * 被缓存的列表页（组件名由 <script setup> 文件名自动推断）：
 * 从详情页返回时保留"加载更多"的进度、筛选条件和滚动位置，不重新请求
 */
const CACHED_VIEWS = ['HomeView', 'ProductListView', 'CategoryView', 'SearchView']
</script>

<template>
  <div class="app-layout">
    <AppHeader />
    <main class="app-main">
      <!-- 路由切换时淡入淡出；列表页用 KeepAlive 缓存；同一个页面组件（如商品详情之间跳转）会被复用 -->
      <RouterView v-slot="{ Component }">
        <Transition name="page-fade" mode="out-in">
          <KeepAlive :include="CACHED_VIEWS" :max="4">
            <component :is="Component" />
          </KeepAlive>
        </Transition>
      </RouterView>
    </main>
    <AppFooter />
    <OfflineBadge />
    <BackToTop />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-main {
  flex: 1;
}
</style>
