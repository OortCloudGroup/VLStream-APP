/*
* @Created by: Qoder
* @Date: 2026-10-28
* @Copyright aPaaS-front-team. All rights reserved.
*/

// 算法仓库封面兜底：后端 imageUrl 普遍为空，管理端用一组渐变色卡代替，
// 这里按算法 id + 仓库 id 取同一个色卡，保证同一条算法每次渲染颜色稳定。
const COVER_COLORS = [
  ['#2f69f8', '#6fa6ff'],
  ['#7a5cf0', '#b39bff'],
  ['#00a6a6', '#5cd6c0'],
  ['#ef6c3b', '#ffb27a'],
  ['#d9447a', '#ff86ad'],
  ['#3a8f5f', '#7fd6a2'],
  ['#4b5bd6', '#8f9cff']
]

const toSeed = (value: any) => {
  const digits = String(value ?? '').replace(/\D/g, '')
  const tail = digits.slice(-6)
  return tail ? Number(tail) : 0
}

const escapeXml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')

// —— 与 PC 端 utils/algorithmCover.js 保持一致的封面解析 ——
// 上传封面：imageUrl 存 minio:// 对象引用，展示必须用后端每次列表现生成的 imagePreviewUrl；
// 预置算法：imageUrl 为 builtin://algorithm-covers/<库目录>/<算法名>.webp，图片随前端打包（src/assets/algorithm-covers，从 PC 端同步）。
const BUILTIN_COVER_PREFIX = 'builtin://algorithm-covers/'
// 旧版本把生成的 300x200 SVG 色卡存进了 imageUrl，按“无封面”处理
const LEGACY_GENERATED_COVER_PREFIX = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIg'
const builtinCovers = import.meta.glob('../assets/algorithm-covers/*/*.webp', {
  eager: true, import: 'default', query: '?url'
}) as Record<string, string>

/** 算法封面地址；没有可用封面时返回空串，由调用方用色卡兜底 */
export function algorithmImageUrl(algorithm: { imagePreviewUrl?: string; imageUrl?: string } | null | undefined) {
  const url = String(algorithm?.imagePreviewUrl || algorithm?.imageUrl || '').trim()
  if (url.startsWith(BUILTIN_COVER_PREFIX)) {
    return builtinCovers[`../assets/algorithm-covers/${url.slice(BUILTIN_COVER_PREFIX.length)}`] || ''
  }
  if (url.startsWith('minio://') || url.startsWith(LEGACY_GENERATED_COVER_PREFIX)) return ''
  return url
}

export function algorithmCoverFallback(id: any, repositoryId: any, name = '') {
  const index = (toSeed(id) + toSeed(repositoryId)) % COVER_COLORS.length
  const [from, to] = COVER_COLORS[index]
  const label = escapeXml(String(name).slice(0, 8))
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200" viewBox="0 0 360 200">' +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>` +
    '<rect width="360" height="200" fill="url(#g)"/>' +
    '<circle cx="300" cy="40" r="90" fill="rgba(255,255,255,0.12)"/>' +
    '<circle cx="46" cy="184" r="72" fill="rgba(255,255,255,0.10)"/>' +
    `<text x="24" y="120" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="26" font-weight="600" fill="#ffffff">${label}</text>` +
    '</svg>'
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
