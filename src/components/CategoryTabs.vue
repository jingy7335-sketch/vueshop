<script setup>
/**
 * 分类标签栏：圆角胶囊样式，选中态为蓝底白字（与示意图一致）
 * - v-model 绑定选中的分类 slug，空字符串表示"全部商品"
 * - 分类较多（24 个）时默认只显示一行，点击"更多分类"展开
 * - 可传入 count 显示每个分类的商品数（搜索结果页使用）
 */
import { computed, ref } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  categories: { type: Array, default: () => [] }, // [{ slug, name, count? }]
  showAll: { type: Boolean, default: true },
  allLabel: { type: String, default: '全部商品' },
  allCount: { type: Number, default: null },
  collapsedCount: { type: Number, default: 6 },
  collapsible: { type: Boolean, default: true },
  loading: { type: Boolean, default: false },
  error: { type: [Object, Error], default: null }, // 分类列表加载失败时传入
})
const emit = defineEmits(['update:modelValue', 'retry'])

const expanded = ref(false)
const canCollapse = computed(
  () => props.collapsible && props.categories.length > props.collapsedCount,
)

/** 收起状态下只显示前 n 个；如果选中的分类在后面，也把它显示出来 */
const visibleCategories = computed(() => {
  if (!canCollapse.value || expanded.value) return props.categories
  const head = props.categories.slice(0, props.collapsedCount)
  const selected = props.categories.find((c) => c.slug === props.modelValue)
  if (selected && !head.includes(selected)) head.push(selected)
  return head
})

function select(slug) {
  if (slug !== props.modelValue) emit('update:modelValue', slug)
}
</script>

<template>
  <div class="category-tabs" role="group" aria-label="商品分类">
    <template v-if="loading && !categories.length">
      <span v-for="n in 6" :key="n" class="pill pill-skeleton" />
    </template>

    <template v-else>
      <button
        v-if="showAll"
        type="button"
        class="pill"
        :class="{ active: modelValue === '' }"
        :aria-pressed="modelValue === ''"
        @click="select('')"
      >
        {{ allLabel }}
        <span v-if="allCount !== null" class="count">{{ allCount }}</span>
      </button>
      <button
        v-for="c in visibleCategories"
        :key="c.slug"
        type="button"
        class="pill"
        :class="{ active: modelValue === c.slug }"
        :aria-pressed="modelValue === c.slug"
        :title="c.enName || c.name"
        @click="select(c.slug)"
      >
        {{ c.name }}
        <span v-if="c.count !== undefined" class="count">{{ c.count }}</span>
      </button>
      <span v-if="error && !categories.length" class="tabs-error" role="alert">
        <AppIcon name="alert" :size="15" /> 分类加载失败
        <button type="button" class="retry-link" @click="emit('retry')">重试</button>
      </span>
      <button
        v-if="canCollapse"
        type="button"
        class="pill pill-toggle"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起' : `更多分类 (${categories.length - collapsedCount})` }}
        <AppIcon name="chevron-down" :size="14" :class="{ flipped: expanded }" />
      </button>
    </template>
  </div>
</template>

<style scoped>
.category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  margin: 24px 0 18px;
}

.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 130px;
  height: 44px;
  padding: 0 18px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: var(--color-pill-bg);
  color: var(--color-text-regular);
  font-size: 15px;
  box-shadow: var(--shadow-card);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.pill:hover:not(.active) {
  color: var(--color-primary);
  border-color: var(--color-primary-soft);
}

.pill:active {
  transform: scale(0.97);
}

.pill.active {
  background: var(--color-primary);
  color: #fff;
  box-shadow: 0 6px 14px -6px rgba(37, 99, 235, 0.55);
}

.count {
  margin-left: auto;
  padding: 0 7px;
  font-size: 12px;
  line-height: 18px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-light);
  color: var(--color-primary);
}

.pill.active .count {
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
}

.pill-toggle {
  min-width: auto;
  color: var(--color-primary);
  background: transparent;
  box-shadow: none;
  border: 1px dashed var(--color-primary-soft);
}

.tabs-error {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-danger);
  font-size: 14px;
}

.retry-link {
  border: none;
  background: none;
  color: var(--color-primary);
  text-decoration: underline;
}

.flipped {
  transform: rotate(180deg);
}

.pill-skeleton {
  background: linear-gradient(90deg, #fff 25%, #eef2f8 37%, #fff 63%);
  background-size: 400% 100%;
  animation: pill-loading 1.4s ease infinite;
}

@keyframes pill-loading {
  from {
    background-position: 100% 50%;
  }
  to {
    background-position: 0 50%;
  }
}

@media (max-width: 768px) {
  .category-tabs {
    gap: 10px;
  }

  .pill {
    min-width: auto;
    height: 38px;
    padding: 0 14px;
    font-size: 14px;
  }
}
</style>
