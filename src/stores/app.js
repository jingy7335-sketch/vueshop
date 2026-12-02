/**
 * 全局应用状态：数据源模式 + 当前数据是否来自本地兜底
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { storage, STORAGE_KEYS } from '@/utils/storage'

export const DATA_MODES = {
  AUTO: 'auto', // 在线优先，网络失败自动降级（默认）
  ONLINE: 'online', // 只用在线接口，失败时显示错误卡片（用于演示"失败重试"）
  OFFLINE: 'offline', // 只用本地数据，完全不访问网络
}

const VALID_MODES = Object.values(DATA_MODES)
const normalizeMode = (m) => (VALID_MODES.includes(m) ? m : null)

export const useAppStore = defineStore('app', () => {
  // 环境变量里的模式（.env 中 VITE_DATA_MODE）。如果不是 auto，说明是启动时强制指定的（如 npm run dev:offline）
  const envMode = normalizeMode(import.meta.env.VITE_DATA_MODE) || DATA_MODES.AUTO
  const lockedByEnv = envMode !== DATA_MODES.AUTO

  // 优先级：环境变量强制指定 > 页面底部开关保存的值 > 默认 auto
  const dataMode = ref(
    lockedByEnv ? envMode : normalizeMode(storage.get(STORAGE_KEYS.DATA_MODE)) || DATA_MODES.AUTO,
  )

  /** 最近一次请求的数据来源：'online' | 'mock' */
  const dataSource = ref('online')
  /** 降级原因（如"网络连接失败"），显示在右下角提示里 */
  const fallbackReason = ref('')

  const usingMock = computed(() => dataSource.value === 'mock')

  function markDataSource(source, reason = '') {
    dataSource.value = source
    fallbackReason.value = source === 'mock' ? reason : ''
  }

  function setDataMode(mode) {
    if (lockedByEnv || !normalizeMode(mode)) return
    dataMode.value = mode
    storage.set(STORAGE_KEYS.DATA_MODE, mode)
  }

  return {
    dataMode,
    lockedByEnv,
    dataSource,
    fallbackReason,
    usingMock,
    markDataSource,
    setDataMode,
  }
})
