<script setup>
/**
 * 星级评分：按分数比例填充 5 颗星（例如 4.6 分 → 第 5 颗星填充 60%）
 */
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  value: { type: Number, default: 0 },
  size: { type: Number, default: 16 },
})

// 每颗星的填充百分比
const fills = computed(() =>
  Array.from({ length: 5 }, (_, i) => Math.round(Math.min(1, Math.max(0, props.value - i)) * 100)),
)
</script>

<template>
  <span class="rating-stars" :aria-label="`评分 ${value} 分（满分 5 分）`" role="img">
    <span v-for="(fill, i) in fills" :key="i" class="star">
      <AppIcon name="star" :size="size" :stroke-width="1.5" class="star-bg" filled />
      <span class="star-fill" :style="{ width: fill + '%' }">
        <AppIcon name="star" :size="size" :stroke-width="1.5" filled />
      </span>
    </span>
  </span>
</template>

<style scoped>
.rating-stars {
  display: inline-flex;
  gap: 2px;
  vertical-align: middle;
}

.star {
  position: relative;
  display: inline-flex;
}

.star-bg {
  color: #e2e8f0;
}

.star-fill {
  position: absolute;
  inset: 0 auto 0 0;
  overflow: hidden;
  color: var(--color-star);
  display: inline-flex;
}
</style>
