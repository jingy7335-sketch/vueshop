<script setup>
/**
 * 离线提示：当页面数据来自本地兜底数据时，在左下角显示"当前为离线演示数据"
 */
import { computed } from 'vue'
import { useAppStore, DATA_MODES } from '@/stores/app'
import AppIcon from './AppIcon.vue'

const app = useAppStore()
const forced = computed(() => app.dataMode === DATA_MODES.OFFLINE)
const visible = computed(() => app.usingMock || forced.value)
const detail = computed(() =>
  forced.value
    ? '已开启离线模式，数据读取自本地 src/mock'
    : `${app.fallbackReason || '网络异常'}，已自动切换为本地数据`,
)
</script>

<template>
  <Transition name="badge">
    <div
      v-if="visible"
      class="offline-badge"
      role="status"
      :title="detail"
      data-testid="offline-badge"
    >
      <span class="dot" />
      <AppIcon name="database" :size="16" />
      <span class="text">当前为离线演示数据</span>
      <span class="detail">{{ detail }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.offline-badge {
  position: fixed;
  left: 20px;
  bottom: 20px;
  z-index: 300;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100vw - 40px);
  padding: 10px 16px;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: var(--radius-pill);
  box-shadow: var(--shadow-pop);
  font-size: 13px;
}

.text {
  font-weight: 600;
}

.detail {
  color: #b45309;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-warning);
  box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.6);
  animation: pulse 1.6s infinite;
}

@keyframes pulse {
  70% {
    box-shadow: 0 0 0 8px rgba(245, 158, 11, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(245, 158, 11, 0);
  }
}

.badge-enter-active,
.badge-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s var(--ease-out);
}

.badge-enter-from,
.badge-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

@media (max-width: 640px) {
  .detail {
    display: none;
  }
}
</style>
