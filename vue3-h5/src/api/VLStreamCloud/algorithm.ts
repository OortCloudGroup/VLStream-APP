/*
* @Created by: 兰舰
* Email: gglanjian@qq.com
* Phone: 16620805419
* @Date: 2024-11-15 10:38:14
 * @Last Modified by: 兰舰
 * @Last Modified time: 2025-01-23 14:35:59
* @Copyright aPaaS-front-team. All rights reserved.
*/
// import { request } from '@/utils/service'
// import config from '@/config'
// function commonFunc<T, K>(interfaceName: string, data: T, method = 'post') {
//   return request<K>({
//     url: config.URL + config.gateWay + 'apaas-vls-server/' + interfaceName,
//     method: method,
//     data: data
//   })
// }

// export function getDeviceList(data) {
//   return commonFunc('/vlsDeviceInfo/page', data, 'GET')
// }

import { request } from '@/utils/service'
import config from '@/config'

// 公共请求函数：统一URL拼接、请求方式、入参处理，泛型支持类型约束
function commonFunc<T, K>(interfaceName: string, data: T, method = 'post', isParams = false) {
  let params = method === 'get' || method === 'delete' || method === 'GET' || method === 'DELETE' ? { params: data } : { data: data }
  if (isParams) {
    params = { params: data }
  }
  return request < K >({
    url: config.URL + config.gateWay + 'apaas-vls-server' + interfaceName,
    method: method,
    ...params
  })
}

/**
 * 算法库分类目录（与 PC 算法管理同源）：本租户分类 + 多租户下的共享预置库，含 parentId/status/sortOrder。
 * 旧的 /vlsAlgorithmRepository/list 只查本租户，新注册租户没有自己的算法库时会是空的。
 */
export function getAlgorithmCatalogCategories() {
  return commonFunc('/vlsAlgorithmCatalog/categories', {}, 'GET')
}

/**
 * 算法库分页：categoryId 含其下级分类，自动隐藏停用分类；记录带 imagePreviewUrl（上传封面的临时预览地址）。
 * size 后端上限 100。
 */
export function getAlgorithmCatalogPage(params: { categoryId?: string; keyword?: string; type?: string; current: number; size: number }) {
  return commonFunc('/vlsAlgorithmCatalog/algorithms', params, 'GET')
}

/**
 * 算法查询
 */
export function getVlsAlgorithmRepositoryt(data) {
  return commonFunc('/vlsAlgorithmRepository/list', data, 'GET')
}

/**
 * 算法查询
 */
export function getVlsAlgorithmt(data) {
  return commonFunc('/vlsAlgorithm/list', data, 'GET')
}

/**
 * 删除算法
 */
export function removeVlsAlgorithmt(data) {
  return commonFunc('/vlsAlgorithm/remove', data, 'GET')
}

/**
 * 算法下发到设备
 */
export function dispatchAlgorithmToDevices(data) {
  return commonFunc('/vlsDeviceInfo/dispatchAlgorithms', data, 'GET')
}
