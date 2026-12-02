/**
 * LocalStorage 封装
 *
 * 1. 统一加 "vueshop:" 前缀，避免和同域名下其他项目的数据冲突；
 * 2. 自动 JSON 序列化 / 反序列化；
 * 3. 用 try/catch 包住：隐私模式、存储已满、数据被手动改坏时都不会让页面崩溃。
 */
const PREFIX = 'vueshop:'

export const STORAGE_KEYS = {
  CART: 'cart',
  FAVORITES: 'favorites',
  DATA_MODE: 'data-mode',
  RECENT: 'recent',
  SEARCH_HISTORY: 'search-history',
}

/** 返回带前缀的完整 key，例如 "vueshop:cart" */
export function fullKey(key) {
  return PREFIX + key
}

export const storage = {
  get(key, defaultValue = null) {
    try {
      const raw = window.localStorage.getItem(fullKey(key))
      return raw === null ? defaultValue : JSON.parse(raw)
    } catch {
      // JSON 解析失败（数据被篡改）或无法访问 localStorage：返回默认值
      return defaultValue
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(fullKey(key), JSON.stringify(value))
      return true
    } catch {
      return false
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(fullKey(key))
    } catch {
      /* 忽略 */
    }
  },
}
