<script setup>
/**
 * 请求失败提示卡片：显示错误原因 + "重试"按钮
 * 父组件监听 retry 事件，重新发起请求
 */
import AppIcon from './AppIcon.vue'

defineProps({
  title: { type: String, default: '数据加载失败' },
  message: { type: String, default: '网络开小差了，请稍后重试' },
  retrying: { type: Boolean, default: false },
  showHome: { type: Boolean, default: true },
})

defineEmits(['retry'])
</script>

<template>
  <div class="error-state" role="alert">
    <div class="icon-wrap">
      <AppIcon name="wifi-off" :size="36" :stroke-width="1.8" />
    </div>
    <h3 class="title">{{ title }}</h3>
    <p class="message">{{ message }}</p>
    <div class="actions">
      <button type="button" class="btn btn-primary" :disabled="retrying" @click="$emit('retry')">
        <AppIcon name="refresh" :size="16" :class="{ spinning: retrying }" />
        {{ retrying ? '重试中…' : '重试' }}
      </button>
      <RouterLink v-if="showHome" to="/" class="btn btn-outline">返回首页</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 56px 24px 60px;
  text-align: center;
  background: var(--color-card);
  border-radius: var(--radius-card);
  border: 1px dashed #f3c6c0;
}

.icon-wrap {
  display: grid;
  place-items: center;
  width: 84px;
  height: 84px;
  margin-bottom: 18px;
  color: var(--color-price);
  background: #fdeeea;
  border-radius: 50%;
}

.title {
  font-size: 18px;
  font-weight: 500;
}

.message {
  margin-top: 6px;
  color: var(--color-text-secondary);
}

.actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.spinning {
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
