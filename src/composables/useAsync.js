/**
 * useAsync —— 把"调用异步函数"时的 loading / error / data 三件套封装起来
 *
 * 详情页、相关推荐等"一次请求拿一份数据"的场景都用它，不用每个页面重复写：
 *   loading.value = true; try { ... } catch { ... } finally { loading.value = false }
 */
import { ref, shallowRef } from 'vue'

export function useAsync(asyncFn, { initialData = null } = {}) {
  // shallowRef：接口数据只整体替换，不需要深层响应式，性能更好
  const data = shallowRef(initialData)
  const loading = ref(false)
  const error = ref(null)

  // 请求序号：快速切换时（例如在详情页连续点不同商品），
  // 只采用"最后一次"请求的结果，避免先发后到的旧数据覆盖新数据（竞态问题）
  let callId = 0
  let lastArgs = []

  async function run(...args) {
    const id = ++callId
    lastArgs = args
    loading.value = true
    error.value = null
    try {
      const result = await asyncFn(...args)
      if (id === callId) data.value = result
      return result
    } catch (e) {
      if (id === callId) error.value = e
      return undefined
    } finally {
      if (id === callId) loading.value = false
    }
  }

  /** 用上一次的参数重新请求（错误卡片的"重试"按钮调用它） */
  const retry = () => run(...lastArgs)

  return { data, loading, error, run, retry }
}
