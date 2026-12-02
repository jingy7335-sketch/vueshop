<script setup>
/**
 * 根组件：顶栏 + 路由出口 + 页脚，以及全局浮层（离线提示、回到顶部）
 */
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import OfflineBadge from '@/components/OfflineBadge.vue'
import BackToTop from '@/components/BackToTop.vue'
</script>

<template>
  <div class="app-layout">
    <AppHeader />
    <main class="app-main">
      <!-- 路由切换时淡入淡出；同一个页面组件（如商品详情之间跳转）会被复用，不会重新创建 -->
      <RouterView v-slot="{ Component }">
        <Transition name="page-fade" mode="out-in">
          <component :is="Component" />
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
