<template>
  <div class="algo-repo">
    <!-- 二级标签：根据接口返回动态生成 -->
    <van-tabs v-model:active="activeTab" class="sub-tabs" line-width="24">
      <van-tab
        v-for="item in tabs"
        :key="item.name"
        :title="$t(item.title)"
        :name="item.name"
      />
    </van-tabs>

    <!-- 顶部提示条 -->
    <div v-if="showTip" class="tip-bar">
      <van-icon name="info-o" class="tip-icon" />
      <span class="tip-text">{{ $t('点击算法即可将算法下发至摄像机终端') }}</span>
      <van-icon name="cross" class="tip-close" @click="showTip = false" />
    </div>

    <!-- 算法卡片网格 -->
    <div>
      <van-pull-refresh
        v-model="refreshing"
        :success-text="$t('刷新成功')"
        @refresh="onRefresh"
      >
        <van-list
          v-if="algoList.length"
          v-model:loading="loading"
          :finished="finished"
          :finished-text="$t('没有更多了')"
          @load="onLoad"
        >
          <div class="card-grid">
            <div
              v-for="item in algoList"
              :key="item.id"
              class="algo-card"
              @click="onClickAlgo(item)"
            >
              <img :src="item.cover" class="card-img" alt="" @error="useCoverFallback(item)" />
              <div class="card-content">
                <div class="card-title">
                  {{ item.name }}
                </div>
                <div class="card-desc">
                  {{ item.desc }}
                </div>
              </div>
            </div>
          </div>
        </van-list>

        <!-- 空态 -->
        <div v-else class="no_data">
          <img src="@/assets/img/daily_activity/no_data.png" />
          <span>{{ $t('暂无数据') }}</span>
        </div>
      </van-pull-refresh>
    </div>

    <oort-popup v-model="showDispatch" position="right" style="width: 100%;height: 100%;" teleport="body">
      <AlgorithmDispatch
        v-if="currentAlgo"
        :algorithm-id="currentAlgo?.id"
        @close="showDispatch = false"
      />
    </oort-popup>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { getAlgorithmCatalogCategories, getAlgorithmCatalogPage } from '@/api/VLStreamCloud/algorithm'
import OortPopup from '@/components/popup/oort_popup.vue'
import AlgorithmDispatch from './AlgorithmDispatch.vue'
import { algorithmCoverFallback, algorithmImageUrl } from '@/utils/algorithmCover'

type TabKey = string

const activeTab = ref<TabKey>('')
const showTip = ref(true)
const showDispatch = ref(false)

// 算法卡片
interface AlgoItem {
  id: number | string
  name: string
  desc: string
  cover: string
  coverFallback: string
}

const allAlgos = ref<AlgoItem[]>([])
const currentAlgo = ref<AlgoItem | null>(null)

const tabs = ref<{ name: TabKey; title: string; repositoryId: string | number }[]>([])

// 分页 & 刷新状态
const refreshing = ref(false)
const loading = ref(false)
const finished = ref(false)
const page = ref(1)
const pageSize = ref(10)

// 获取算法库分类：与 PC「算法管理」平铺导航一致，tab 为启用的一级分类（含共享预置库），
// 选中后后端按该分类及其下级分类查询。分类 ID 是 Java Long，一律按字符串处理。
const fetchAlgorithmRepository = async() => {
  const res: any = await getAlgorithmCatalogCategories()
  if (res && res.code === 200 && Array.isArray(res.data)) {
    // 后端已按 sortOrder、id 排好序
    tabs.value = res.data
      .filter((item: any) => !item.parentId || String(item.parentId) === '0')
      .filter((item: any) => Number(item.status) === 1)
      .map((item: any) => ({
        name: String(item.id),
        title: item.name || '未命名仓库',
        repositoryId: String(item.id)
      }))
    if (!tabs.value.some(tab => tab.name === activeTab.value)) {
      activeTab.value = tabs.value[0]?.name || ''
    }
  } else {
    allAlgos.value = []
    tabs.value = []
  }
}

// 查询算法列表
const fetchAlgorithmListByActiveTab = async() => {
  const currentTab = tabs.value.find(t => t.name === activeTab.value)
  if (!currentTab || !currentTab.repositoryId) {
    allAlgos.value = []
    return
  }

  try {
    const res: any = await getAlgorithmCatalogPage({
      categoryId: String(currentTab.repositoryId),
      current: page.value,
      size: pageSize.value
    })
    if (res && res.code === 200 && res.data && Array.isArray(res.data.records)) {
      const list = res.data.records.map((item: any, index: number) => {
        const id = item.id ?? index
        const name = item.name || ''
        const fallback = algorithmCoverFallback(id, currentTab.repositoryId, name)
        return {
          id,
          name,
          desc: item.description || '',
          // 上传封面用 imagePreviewUrl、预置封面用随包图片；都没有时用色卡兜底
          cover: algorithmImageUrl(item) || fallback,
          coverFallback: fallback
        }
      })

      if (page.value === 1) {
        allAlgos.value = list
      } else {
        allAlgos.value = [...allAlgos.value, ...list]
      }

      const total = (res.data && (res.data.total || res.data.count)) || 0
      if (!total || allAlgos.value.length >= total || list.length === 0) {
        finished.value = true
      } else {
        page.value += 1
      }
    } else {
      if (page.value === 1) {
        allAlgos.value = []
      }
      finished.value = true
    }
  } catch (e) {
    if (page.value === 1) {
      allAlgos.value = []
    }
    finished.value = true
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

onMounted(() => {
  fetchAlgorithmRepository()
})

// 监听 tab 变化
watch(activeTab, () => {
  finished.value = false
  page.value = 1
  allAlgos.value = []
  fetchAlgorithmListByActiveTab()
})

// 当前展示的算法列表
const algoList = computed(() => allAlgos.value)

const onClickAlgo = (item: AlgoItem) => {
  currentAlgo.value = item
  showDispatch.value = true
}

// 图片地址加载失败时切到本地色卡，避免卡片出现裂图
const useCoverFallback = (item: AlgoItem) => {
  if (item.cover !== item.coverFallback) item.cover = item.coverFallback
}

// 上拉加载更多
const onLoad = () => {
  if (loading.value || finished.value) return
  loading.value = true
  fetchAlgorithmListByActiveTab()
}

// 下拉刷新：分类和算法一起重新拉取（后台改了分类/封面后，下拉即可同步；封面预览地址也会重新签发）
const onRefresh = async() => {
  refreshing.value = true
  finished.value = false
  page.value = 1
  allAlgos.value = []
  const before = activeTab.value
  try {
    await fetchAlgorithmRepository()
  } catch (e) {
    // 分类刷新失败时沿用现有 tab
  }
  // 分类刷新导致切 tab 时由 watch(activeTab) 负责拉取，避免重复请求
  if (activeTab.value === before) fetchAlgorithmListByActiveTab()
  else refreshing.value = false
}
</script>

<style scoped lang="scss">
.algo-repo {
  position: relative;
  z-index: 1;
}

.sub-tabs {
  --van-tabs-nav-background: transparent;
}

.tip-bar {
  margin: 10px 0;
  padding: 12px 13px;
  background:var(--vl-accent-soft);
  border-radius:6px;
  display: flex;
  align-items: center;
  gap: 5px;
  color:var(--vl-accent);
  font-size:12px;
}

:deep(.van-tab--active .van-tab__text){
  color: var(--vl-accent);
}

:deep(.van-tabs__line){
  background:var(--vl-accent);
}

.tip-icon {
  color:var(--vl-accent);
  padding-top: 2px;
}

.tip-text {
  flex: 1;
}

.tip-close {
  color:var(--vl-accent);
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.algo-card {
  background:var(--vl-surface);
  border-radius:var(--vl-radius);
  overflow: hidden;
}

.card-img {
  width: 100%;
  height: 100px;
  object-fit: cover;
}

.card-content {
  padding: 12px;
}

.card-title {
  line-height: 19px;
  font-weight: 600;
  color: #333333;
  font-size: 14px;
  margin-bottom: 8px;
}

.card-desc {
  line-height: 18px;
  color: #666666;
  font-size: 12px;
  letter-spacing: 0.34px;
}

// 暂无数据（同 eventPat.vue）
.no_data {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  width: 100%;

  img {
    width: 162px;
    height: auto;
  }

  span {
    margin: 4px 0;
    font-size: 16px;
    color: #999;
    text-align: center;
  }
}
</style>

