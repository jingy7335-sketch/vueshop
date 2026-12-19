/**
 * Axios 实例与拦截器 —— 整个项目唯一发请求的地方
 *
 * 职责：
 * 1. 统一 baseURL、超时时间（8 秒）；
 * 2. 响应拦截器把 response.data 直接返回，页面拿到的就是接口数据本身；
 * 3. 统一把各种错误翻译成中文提示（超时 / 断网 / 404 / 5xx）；
 * 4. 离线降级：网络错误或超时时，自动改用本地 mock 数据，保证演示不中断。
 */
import axios from 'axios'
import { useAppStore, DATA_MODES } from '@/stores/app'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://dummyjson.com',
  timeout: Number(import.meta.env.VITE_REQUEST_TIMEOUT) || 8000,
})

/**
 * 本地数据模块约 240KB，用动态 import 拆成独立的 chunk：
 * 正常在线时不影响首屏加载，只有真正需要降级时才加载（main.js 会在空闲时预加载）。
 */
let mockServerPromise = null
export function loadMockServer() {
  if (!mockServerPromise) mockServerPromise = import('./mockServer.js')
  return mockServerPromise
}

/** 判断是否属于"网络层面"的失败：没有收到服务器响应（断网/超时/DNS 失败）或服务器 5xx */
function isNetworkFailure(error) {
  if (!error.response) return true
  return error.response.status >= 500
}

/** 把 axios 错误转换成带中文提示的 Error，页面直接显示 error.message 即可 */
export function normalizeError(error) {
  if (error?.isNormalized) return error
  const status = error?.response?.status
  let message
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    message = '请求超时，请检查网络后重试'
  } else if (!error?.response) {
    message = '网络连接失败，请检查网络后重试'
  } else if (status === 404) {
    message = '请求的数据不存在（404）'
  } else if (status >= 500) {
    message = '服务器开小差了，请稍后重试'
  } else {
    message = error.response.data?.message || `请求失败（${status}）`
  }
  const normalized = new Error(message)
  normalized.status = status
  normalized.code = error?.code
  normalized.isNormalized = true
  normalized.cause = error
  return normalized
}

let offlineNoticeShown = false

// ---------- 请求拦截器 ----------
request.interceptors.request.use((config) => {
  const app = useAppStore()
  // 强制离线模式：替换适配器，请求不会真正发出，直接读本地数据
  if (app.dataMode === DATA_MODES.OFFLINE) {
    if (!offlineNoticeShown) {
      offlineNoticeShown = true
      console.info(
        '[VueShop] 已开启离线模式：数据读取自 src/mock/*.json，图片读取自 public/mock-images/',
      )
    }
    config.__fromMock = true
    config.adapter = async (cfg) => (await loadMockServer()).mockAdapter(cfg)
  }
  return config
})

// ---------- 响应拦截器 ----------
request.interceptors.response.use(
  (response) => {
    useAppStore().markDataSource(response.config.__fromMock ? 'mock' : 'online')
    // 只返回接口数据本身，页面里不用再写 res.data
    return response.data
  },
  async (error) => {
    // 主动取消的请求（例如搜索联想输入太快）直接忽略，不降级也不提示
    if (axios.isCancel(error)) return Promise.reject(error)

    const app = useAppStore()
    const { config } = error

    // 自动模式下，网络失败 → 降级读取本地数据
    if (app.dataMode === DATA_MODES.AUTO && config && isNetworkFailure(error)) {
      try {
        const { resolveMock } = await loadMockServer()
        const data = await resolveMock(config)
        app.markDataSource('mock', normalizeError(error).message)
        // 页面上只提示"当前为离线演示数据"，技术细节输出到控制台（答辩时可以打开控制台查看）
        console.info(
          `[VueShop] 接口 ${config.url} 请求失败（${error.message}），已改用本地数据 src/mock/products.json，图片改用 public/mock-images/`,
        )
        return data
      } catch (mockError) {
        return Promise.reject(normalizeError(mockError))
      }
    }

    return Promise.reject(normalizeError(error))
  },
)

export default request
