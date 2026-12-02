<script setup>
/**
 * 分页器：上一页 / 页码（过多时用 … 省略）/ 下一页 / 跳转到指定页
 * 使用 v-model 绑定当前页码
 */
import { computed, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  modelValue: { type: Number, default: 1 },
  total: { type: Number, default: 0 },
  pageSize: { type: Number, default: 12 },
})
const emit = defineEmits(['update:modelValue'])

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

/**
 * 生成页码列表，例如共 17 页、当前第 8 页：
 * [1, '…', 6, 7, 8, 9, 10, '…', 17]
 */
const pages = computed(() => {
  const total = totalPages.value
  const cur = props.modelValue
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const start = Math.max(2, Math.min(cur - 2, total - 5))
  const end = Math.min(total - 1, Math.max(cur + 2, 6))
  const list = [1]
  if (start > 2) list.push('left-ellipsis')
  for (let i = start; i <= end; i++) list.push(i)
  if (end < total - 1) list.push('right-ellipsis')
  list.push(total)
  return list
})

function go(page) {
  const target = Math.min(totalPages.value, Math.max(1, Math.floor(Number(page)) || 1))
  if (target !== props.modelValue) emit('update:modelValue', target)
}

// 跳转输入框
const jumpValue = ref('')
watch(
  () => props.modelValue,
  () => (jumpValue.value = ''),
)
function jump() {
  if (jumpValue.value === '') return
  go(jumpValue.value)
  jumpValue.value = ''
}
</script>

<template>
  <nav v-if="total > 0" class="pagination" aria-label="分页">
    <button
      type="button"
      class="pager-btn"
      :disabled="modelValue <= 1"
      aria-label="上一页"
      @click="go(modelValue - 1)"
    >
      <AppIcon name="chevron-left" :size="16" />
    </button>

    <template v-for="p in pages" :key="p">
      <span v-if="typeof p === 'string'" class="ellipsis">…</span>
      <button
        v-else
        type="button"
        class="pager-btn"
        :class="{ active: p === modelValue }"
        :aria-current="p === modelValue ? 'page' : undefined"
        @click="go(p)"
      >
        {{ p }}
      </button>
    </template>

    <button
      type="button"
      class="pager-btn"
      :disabled="modelValue >= totalPages"
      aria-label="下一页"
      @click="go(modelValue + 1)"
    >
      <AppIcon name="chevron-right" :size="16" />
    </button>

    <span class="summary">共 {{ total }} 件，第 {{ modelValue }}/{{ totalPages }} 页</span>
    <label class="jump">
      跳至
      <input
        v-model="jumpValue"
        class="jump-input"
        inputmode="numeric"
        aria-label="跳转页码"
        @keydown.enter="jump"
      />
      页
    </label>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 36px;
}

.pager-btn {
  display: inline-grid;
  place-items: center;
  min-width: 38px;
  height: 38px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: #fff;
  color: var(--color-text-regular);
  font-variant-numeric: tabular-nums;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.pager-btn:hover:not(:disabled):not(.active) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.pager-btn.active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: #fff;
  font-weight: 500;
}

.pager-btn:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.ellipsis {
  min-width: 24px;
  text-align: center;
  color: var(--color-text-placeholder);
}

.summary {
  margin-left: 12px;
  color: var(--color-text-secondary);
}

.jump {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-secondary);
}

.jump-input {
  width: 52px;
  height: 34px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  text-align: center;
  outline: none;
}

.jump-input:focus {
  border-color: var(--color-primary);
}
</style>
