<script setup>
/**
 * 列表结果数量："共 16 件商品"；有筛选条件时："共 16 件 · 筛选后 13 件"
 * 全部商品、分类、搜索三个列表页共用，保证口径一致
 * scope：筛选范围的说明，例如全部商品页的价格筛选只作用于当前页，传 "本页"
 */
defineProps({
  total: { type: Number, default: 0 },
  filtered: { type: Number, default: null }, // null 表示没有筛选条件
  scope: { type: String, default: '' },
})
</script>

<template>
  <span class="result-count" data-testid="result-count">
    <template v-if="filtered === null">共 {{ total }} 件商品</template>
    <template v-else>
      共 {{ total }} 件 · {{ scope }}筛选后 <strong>{{ filtered }}</strong> 件
    </template>
  </span>
</template>

<style scoped>
.result-count {
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

strong {
  font-weight: 500;
  color: var(--color-primary);
}
</style>
