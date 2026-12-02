/**
 * 统一的消息提示 / 确认框封装
 * 页面里只调用 toast.success() / confirmDialog()，不直接依赖 Element Plus，
 * 以后想换成别的 UI 库，只需要改这一个文件。
 */
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'

const base = { offset: 96, grouping: true, duration: 2000 }

export const toast = {
  success: (message) => ElMessage({ ...base, type: 'success', message }),
  warning: (message) => ElMessage({ ...base, type: 'warning', message }),
  error: (message) => ElMessage({ ...base, type: 'error', message, duration: 3000 }),
  info: (message) => ElMessage({ ...base, type: 'info', message }),
}

/**
 * 二次确认框，用户点"确定"返回 true，点"取消"或关闭返回 false
 */
export async function confirmDialog(message, title = '提示', options = {}) {
  try {
    await ElMessageBox.confirm(message, title, {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      autofocus: false,
      ...options,
    })
    return true
  } catch {
    return false
  }
}
