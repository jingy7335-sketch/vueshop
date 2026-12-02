<script setup>
/**
 * 已选筛选条件："已选：[手机配件 ×] [¥100 – ¥500 ×] 清除全部"
 * 让用户一眼看到当前生效的条件，并能单独移除某一个
 * chips: [{ key, label }]
 */
import AppIcon from './AppIcon.vue'

defineProps({
  chips: { type: Array, default: () => [] },
})
const emit = defineEmits(['remove', 'clear'])
</script>

<template>
  <div v-if="chips.length" class="active-filters" data-testid="active-filters">
    <span class="label">已选：</span>
    <button
      v-for="chip in chips"
      :key="chip.key"
      type="button"
      class="filter-chip"
      :aria-label="`移除筛选条件 ${chip.label}`"
      @click="emit('remove', chip.key)"
    >
      {{ chip.label }}
      <AppIcon name="close" :size="12" />
    </button>
    <button v-if="chips.length > 1" type="button" class="clear-all" @click="emit('clear')">
      清除全部
    </button>
  </div>
</template>

<style scoped>
.active-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: -6px 0 16px;
}

.label {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px 0 12px;
  border: 1px solid var(--color-primary-soft);
  border-radius: var(--radius-pill);
  background: var(--color-primary-light);
  font-size: 13px;
  color: var(--color-primary);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.filter-chip:hover {
  color: #fff;
  background: var(--color-primary);
}

.clear-all {
  border: none;
  background: none;
  font-size: 13px;
  color: var(--color-text-secondary);
  text-decoration: underline;
}

.clear-all:hover {
  color: var(--color-danger);
}
</style>
