<script setup>
/**
 * 排序 + 价格区间筛选工具栏
 * - 排序：v-model:sort，取值见 utils/sort.js（由接口 sortBy/order 参数实现）
 * - 价格区间：输入后点"确定"触发 apply-price，点"重置"触发 reset-price（在客户端过滤）
 */
import { ref, watch } from 'vue'
import { SORT_OPTIONS } from '@/utils/sort'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  sort: { type: String, default: 'default' },
  priceMin: { type: Number, default: null },
  priceMax: { type: Number, default: null },
  hint: { type: String, default: '' },
})
const emit = defineEmits(['update:sort', 'apply-price', 'reset-price'])

// 输入框里的草稿值；点"确定"后才真正生效
const draftMin = ref(props.priceMin ?? '')
const draftMax = ref(props.priceMax ?? '')
watch(
  () => [props.priceMin, props.priceMax],
  ([min, max]) => {
    draftMin.value = min ?? ''
    draftMax.value = max ?? ''
  },
)

function apply() {
  emit('apply-price', { min: draftMin.value, max: draftMax.value })
}

function reset() {
  draftMin.value = ''
  draftMax.value = ''
  emit('reset-price')
}
</script>

<template>
  <div class="filter-bar">
    <div class="sort-group" role="radiogroup" aria-label="排序方式">
      <AppIcon name="sort" :size="16" class="bar-icon" />
      <button
        v-for="opt in SORT_OPTIONS"
        :key="opt.value"
        type="button"
        role="radio"
        class="sort-btn"
        :class="{ active: sort === opt.value }"
        :aria-checked="sort === opt.value"
        @click="emit('update:sort', opt.value)"
      >
        {{ opt.label }}
      </button>
    </div>

    <form class="price-group" @submit.prevent="apply">
      <AppIcon name="filter" :size="16" class="bar-icon" />
      <span class="label">价格</span>
      <input
        v-model="draftMin"
        class="price-input"
        type="number"
        min="0"
        step="any"
        placeholder="¥ 最低"
        aria-label="最低价格"
      />
      <span class="sep">—</span>
      <input
        v-model="draftMax"
        class="price-input"
        type="number"
        min="0"
        step="any"
        placeholder="¥ 最高"
        aria-label="最高价格"
      />
      <button type="submit" class="btn btn-primary btn-sm">确定</button>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="priceMin === null && priceMax === null && draftMin === '' && draftMax === ''"
        @click="reset"
      >
        重置
      </button>
    </form>

    <p v-if="hint" class="hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
  margin-bottom: 18px;
  padding: 12px 16px;
  background: var(--color-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
}

.sort-group,
.price-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.bar-icon {
  color: var(--color-text-placeholder);
  margin-right: 4px;
}

.sort-btn {
  height: 32px;
  padding: 0 14px;
  border: none;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-text-regular);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.sort-btn:hover:not(.active) {
  color: var(--color-primary);
}

.sort-btn.active {
  background: var(--color-primary-light);
  color: var(--color-primary);
  font-weight: 500;
}

.label {
  color: var(--color-text-secondary);
  margin-right: 4px;
}

.price-input {
  width: 96px;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-input-bg);
  outline: none;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.price-input:focus {
  border-color: var(--color-primary);
  background: #fff;
}

/* 去掉 number 输入框的上下箭头 */
.price-input::-webkit-outer-spin-button,
.price-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.price-input[type='number'] {
  -moz-appearance: textfield;
  appearance: textfield;
}

.sep {
  color: var(--color-text-placeholder);
}

.price-group .btn {
  margin-left: 4px;
}

.hint {
  flex-basis: 100%;
  font-size: 13px;
  color: var(--color-text-secondary);
}
</style>
