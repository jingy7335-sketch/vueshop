<script setup>
/**
 * 价格显示组件：统一"¥ + 两位小数"的格式和红色样式
 * 整数部分大、小数部分小（¥49.99 → ¥49 + .99），这是电商网站常见的价格排版，视觉重点落在整数上
 * 注意：DummyJSON 返回的是模拟数值，这里直接用 ¥ 展示，不做汇率换算
 */
import { computed } from 'vue'
import { formatAmount } from '@/utils/format'

const props = defineProps({
  value: { type: Number, default: 0 },
  size: { type: String, default: 'md' }, // sm | md | lg | xl
})

/** "1,099.99" → { int: '1,099', dec: '.99' } */
const parts = computed(() => {
  const [int, dec] = formatAmount(props.value).split('.')
  return { int, dec: `.${dec}` }
})
</script>

<template>
  <span class="price-text" :class="`price-${size}`">
    <span class="symbol">¥</span><span class="int">{{ parts.int }}</span
    ><span class="dec">{{ parts.dec }}</span>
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
  font-size: 0.72em;
}

.dec {
  font-size: 0.72em;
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
  font-size: 38px;
  letter-spacing: -0.5px;
}
</style>
