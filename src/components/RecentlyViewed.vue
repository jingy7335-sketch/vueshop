<script setup>
/**
 * 最近浏览：一行紧凑商品卡片（数据来自 history store，刷新后不丢失）
 * 复用 ProductGrid 的紧凑模式，和全站的横版商品卡片保持同一种样式
 * 购物车页、商品详情页底部使用；excludeId 用于在详情页排除当前正在看的商品
 */
import { computed } from 'vue'
import { useHistoryStore } from '@/stores/history'
import ProductGrid from './ProductGrid.vue'

const props = defineProps({
  excludeId: { type: [Number, String], default: null },
  max: { type: Number, default: 6 },
  title: { type: String, default: '最近浏览' },
})

const history = useHistoryStore()
const items = computed(() =>
  history.recent.filter((i) => i.id !== Number(props.excludeId)).slice(0, props.max),
)
</script>

<template>
  <section v-if="items.length" class="recent" data-testid="recently-viewed">
    <header class="recent-head">
      <h2 class="recent-title">{{ title }}</h2>
      <button type="button" class="clear-btn" @click="history.clearRecent()">清空记录</button>
    </header>
    <ProductGrid compact :products="items" />
  </section>
</template>

<style scoped>
.recent {
  margin-top: 36px;
}

.recent-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 14px;
}

.recent-title {
  font-size: 18px;
  font-weight: 500;
}

.clear-btn {
  border: none;
  background: none;
  font-size: 13px;
  color: var(--color-text-secondary);
  transition: color var(--transition-fast);
}

.clear-btn:hover {
  color: var(--color-primary);
}
</style>
