<script setup>
/**
 * 价格显示组件：统一"¥ + 两位小数"的格式和红色样式
 * 注意：DummyJSON 返回的是模拟数值，这里直接用 ¥ 展示，不做汇率换算
 */
import { computed } from 'vue'
import { formatAmount } from '@/utils/format'

const props = defineProps({
  value: { type: Number, default: 0 },
  size: { type: String, default: 'md' }, // sm | md | lg | xl
})

const text = computed(() => formatAmount(props.value))
</script>

<template>
  <span class="price-text" :class="`price-${size}`">
    <span class="symbol">¥</span>{{ text }}
  </span>
</template>

<style scoped>
.price-text {
  color: var(--color-price);
  font-weight: 500;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.symbol {
  margin-right: 2px;
  font-size: 0.78em;
}

.price-sm {
  font-size: 15px;
}

.price-md {
  font-size: 22px;
}

.price-lg {
  font-size: 26px;
}

.price-xl {
  font-size: 36px;
  font-weight: 500;
  letter-spacing: -0.5px;
}
</style>
