<script setup>
/**
 * 面包屑导航：首页 / 分类 / 商品详情
 * items: [{ label, to? }]，最后一项是当前页面，不可点击
 */
defineProps({
  items: { type: Array, default: () => [] },
})
</script>

<template>
  <nav class="breadcrumb" aria-label="面包屑">
    <template v-for="(item, i) in items" :key="i">
      <RouterLink v-if="item.to && i < items.length - 1" :to="item.to" class="crumb link">
        {{ item.label }}
      </RouterLink>
      <span v-else class="crumb current" aria-current="page">{{ item.label }}</span>
      <span v-if="i < items.length - 1" class="sep">/</span>
    </template>
  </nav>
</template>

<style scoped>
.breadcrumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  color: var(--color-text-secondary);
}

.link {
  transition: color var(--transition-fast);
}

.link:hover {
  color: var(--color-primary);
}

.current {
  color: var(--color-text-secondary);
}

.sep {
  color: var(--color-text-placeholder);
}
</style>
