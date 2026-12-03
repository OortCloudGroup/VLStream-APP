/*
 * SPDX-FileCopyrightText: 2026 OortCloud (https://vls.oortcloudsmart.com/en/)
 * SPDX-License-Identifier: MIT
 *
 * 账号自助注销（App Store Guideline 5.1.1(v) 合规）
 *
 * 设计要点：
 * - 用户自己发起，服务端仅删除「当前登录令牌对应的账号」，不接受任何 userId 入参，
 *   因此普通 App 账号无需管理员权限即可注销，符合 Apple「without extra steps、
 *   不要求客服/新建账号/额外注册」的要求。
 * - single 集群走 vls-server（本地 BladeX），multi 走 apaas-vls-server；
 *   两者路径一致，仅服务名不同。
 * - 请求头由 utils/service.ts 统一注入（Authorization / blade-auth / AccessToken），
 *   本文件不自行拼 token。
 */

import { request } from '@/utils/service'
import config from '@/config'

// single 集群：vls-server；multi 集群：apaas-vls-server
const accountService = () => (config.authMode === 'local' ? 'vls-server' : 'apaas-vls-server')

/**
 * 注销当前登录账号
 * 后端接口：POST {gateway}/{accountService}/system/user/selfDelete
 * 服务端只依据当前令牌解析用户身份并删除，不信任客户端传入的用户标识。
 */
export function deleteSelf() {
  return request({
    url: `${config.URL}${config.gateWay}${accountService()}/system/user/selfDelete`,
    method: 'post'
  })
}
