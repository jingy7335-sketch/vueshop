<script setup>
/**
 * 最近浏览：横向一排小卡片（数据来自 history store，刷新后不丢失）
 * 购物车页、商品详情页底部使用；excludeId 用于在详情页排除当前正在看的商品
 */
import { computed } from 'vue'
import { useHistoryStore } from '@/stores/history'
import { rememberProduct } from '@/composables/useProductHero'
import ProductImage from './ProductImage.vue'
import PriceText from './PriceText.vue'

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
    <ul class="recent-list">
      <li v-for="item in items" :key="item.id">
        <RouterLink
          :to="`/product/${item.id}`"
          class="recent-item"
          :title="item.title"
          @click="rememberProduct(item)"
        >
          <ProductImage
            class="recent-thumb"
            :src="item.thumbnail"
            :alt="item.title"
            :icon-size="20"
          />
          <span class="recent-name">{{ item.title }}</span>
          <PriceText :value="item.price" size="sm" />
        </RouterLink>
      </li>
    </ul>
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

.recent-list {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 14px;
}

.recent-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  height: 100%;
  padding: 10px;
  border-radius: var(--radius-card);
  background: var(--color-card);
  box-shadow: var(--shadow-card);
  transition:
    transform var(--transition),
    box-shadow var(--transition);
}

.recent-item:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-hover);
}

.recent-thumb {
  width: 100%;
  aspect-ratio: 1;
}

.recent-thumb :deep(img) {
  padding: 10px;
}

.recent-name {
  overflow: hidden;
  font-size: 13px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

@media (max-width: 1100px) {
  .recent-list {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .recent-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
