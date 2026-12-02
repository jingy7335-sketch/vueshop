<script setup>
/**
 * 页脚：模拟数据声明 + 数据源切换开关（演示用）
 * 切换数据源后刷新页面，让所有数据按新模式重新请求
 */
import { computed } from 'vue'
import { useAppStore, DATA_MODES } from '@/stores/app'

const app = useAppStore()

const modeOptions = [
  { value: DATA_MODES.AUTO, label: '自动（在线优先，失败降级）' },
  { value: DATA_MODES.ONLINE, label: '仅在线（失败显示重试）' },
  { value: DATA_MODES.OFFLINE, label: '离线演示数据' },
]

const mode = computed({
  get: () => app.dataMode,
  set: (val) => {
    app.setDataMode(val)
    window.location.reload()
  },
})
</script>

<template>
  <footer class="app-footer">
    <div class="container footer-inner">
      <div class="brand">
        <span class="logo">VueShop</span>
        <p>综合课程设计I · 基于 Vue3 的在线商城前端设计与实现</p>
      </div>
      <p class="note">
        商品数据来自 DummyJSON 模拟接口，价格为接口返回的模拟数值（统一以 ¥
        显示）；下单为模拟提交，不涉及真实支付。
      </p>
      <label class="data-mode">
        <span>数据源</span>
        <select v-model="mode" :disabled="app.lockedByEnv" data-testid="data-mode">
          <option v-for="opt in modeOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
        <small v-if="app.lockedByEnv">（已由环境变量锁定）</small>
      </label>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  margin-top: auto;
  padding: 28px 0 32px;
  background: #fff;
  border-top: 1px solid var(--color-border);
  font-size: 13px;
  color: var(--color-text-secondary);
}

.footer-inner {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 16px 40px;
}

.logo {
  font-size: 20px;
  font-weight: 500;
  color: var(--color-primary);
}

.note {
  max-width: 560px;
}

.data-mode {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.data-mode select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-input-bg);
  font-size: 13px;
  cursor: pointer;
}

@media (max-width: 900px) {
  .footer-inner {
    grid-template-columns: 1fr;
  }
}
</style>
