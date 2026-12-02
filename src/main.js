/**
 * 应用入口：创建 Vue 应用，安装 Pinia（状态管理）和 Router（路由）
 */
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { loadMockServer } from './api/request'

import './styles/variables.css'
import './styles/base.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.mount('#app')

/**
 * 浏览器空闲时预加载离线兜底数据模块：
 * 万一演示过程中断网，降级数据已经在内存里，不需要再去下载。
 */
const whenIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 2000))
whenIdle(() => loadMockServer())
