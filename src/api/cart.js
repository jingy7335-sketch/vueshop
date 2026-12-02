/**
 * 购物车 / 订单相关接口
 * DummyJSON 的写入接口是"模拟"的：会返回正确格式的结果，但服务器上不会真的保存数据。
 */
import request from './request'

/**
 * 模拟提交订单  POST /carts/add
 * @param {Array<{id:number, quantity:number}>} items 购物车商品
 * @param {number} userId DummyJSON 中的用户 id，这里固定用演示用户 1
 */
export function submitOrder(items, userId = 1) {
  return request.post('/carts/add', {
    userId,
    products: items.map(({ id, quantity }) => ({ id, quantity })),
  })
}
