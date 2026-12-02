<script setup>
/**
 * 404 页面：所有未匹配的路由都会显示这里（路由表最后一条 /:pathMatch(.*)*）
 */
import { useRoute } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'

const route = useRoute()
</script>

<template>
  <div class="container page-section">
    <EmptyState
      type="notfound"
      title="页面走丢了"
      :description="`没有找到页面「${route.fullPath}」，可能是链接写错了或页面已被移除`"
    >
      <RouterLink to="/" class="btn btn-primary">返回首页</RouterLink>
      <RouterLink to="/products" class="btn btn-outline">去逛逛全部商品</RouterLink>
    </EmptyState>
  </div>
</template>
