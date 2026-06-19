<template>
  <div class="node-tree-container">
    <div class="tree-header">
      <h3 class="text-lg font-bold text-cyan-400">OPC-UA 节点树</h3>
      <el-tag :type="store.isConnected ? 'success' : 'danger'" size="small">
        {{ store.isConnected ? '已连接' : '未连接' }}
      </el-tag>
    </div>

    <!-- 质量统计栏 -->
    <div class="quality-stats-bar">
      <div class="quality-stat-item quality-good">
        <span class="stat-dot"></span>
        <span class="stat-label">正常</span>
        <span class="stat-count">{{ store.goodQualityCount ?? 0 }}</span>
      </div>
      <div class="quality-stat-item quality-uncertain">
        <span class="stat-dot"></span>
        <span class="stat-label">不确定</span>
        <span class="stat-count">{{ store.uncertainQualityCount ?? 0 }}</span>
      </div>
      <div class="quality-stat-item quality-bad">
        <span class="stat-dot"></span>
        <span class="stat-label">异常</span>
        <span class="stat-count">{{ store.badQualityCount ?? 0 }}</span>
      </div>
    </div>

    <el-tree
      :data="store.nodeTree"
      :props="treeProps"
      node-key="id"
      highlight-current
      default-expand-all
      @node-click="handleNodeClick"
      class="dark-tree"
    >
      <template #default="{ node, data }">
        <span
          class="custom-tree-node"
          :class="getNodeQualityClass(data)"
        >
          <el-icon v-if="data.type === 'Object'" class="text-yellow-400">
            <Folder />
          </el-icon>
          <el-icon v-else-if="data.type === 'Variable'" class="text-green-400">
            <DataLine />
          </el-icon>
          <span class="node-label">{{ data.name }}</span>
          <el-badge
            v-if="data.type === 'Object' && getAbnormalCount(data.id) > 0"
            :value="getAbnormalCount(data.id)"
            :type="getAggregatedQuality(data.id) === 'Bad' ? 'danger' : 'warning'"
            class="ml-1"
            :max="99"
          />
          <el-tag
            v-if="data.type === 'Variable' && data.quality"
            :type="data.quality === 'Good' ? 'success' : data.quality === 'Bad' ? 'danger' : 'warning'"
            size="small"
            class="ml-2"
            effect="dark"
          >
            {{ data.quality }}
          </el-tag>
          <span v-if="data.type === 'Variable' && data.value !== undefined" class="node-value">
            {{ data.value }}{{ data.unit ? ' ' + data.unit : '' }}
          </span>
        </span>
      </template>
    </el-tree>

    <!-- 节点详情面板 -->
    <div v-if="store.selectedNode" class="node-detail-panel">
      <el-divider />
      <h4 class="text-sm font-bold text-cyan-300 mb-2">节点详情</h4>
      <el-descriptions :column="1" size="small" border class="dark-descriptions">
        <el-descriptions-item label="名称">{{ store.selectedNode.name }}</el-descriptions-item>
        <el-descriptions-item label="Node ID">{{ store.selectedNode.nodeId }}</el-descriptions-item>
        <el-descriptions-item label="类型">
          <el-tag size="small">{{ store.selectedNode.type }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item v-if="store.selectedNode.dataType" label="数据类型">
          {{ store.selectedNode.dataType }}
        </el-descriptions-item>
        <el-descriptions-item v-if="store.selectedNode.value !== undefined" label="当前值">
          <span class="text-green-400 font-mono">
            {{ store.selectedNode.value }}{{ store.selectedNode.unit ? ' ' + store.selectedNode.unit : '' }}
          </span>
        </el-descriptions-item>
        <el-descriptions-item v-if="store.selectedNode.quality" label="质量码">
          <el-tag
            :type="store.selectedNode.quality === 'Good' ? 'success' : 'danger'"
            size="small"
          >
            {{ store.selectedNode.quality }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item v-if="store.selectedNode.description" label="描述">
          {{ store.selectedNode.description }}
        </el-descriptions-item>
      </el-descriptions>

      <div class="mt-3 flex gap-2">
        <el-button
          v-if="store.selectedNode.type === 'Variable'"
          type="primary"
          size="small"
          @click="handleSubscribe"
        >
          {{ isSubscribed ? '取消订阅' : '订阅' }}
        </el-button>
        <el-button
          v-if="store.selectedNode.type === 'Variable'"
          type="info"
          size="small"
          @click="handleReadValue"
        >
          读取
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Folder, DataLine } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useOpcuaStore } from '../store/opcua'
import type { OPCUANode } from '../types'

const store = useOpcuaStore()

const treeProps = {
  children: 'children',
  label: 'name'
}

const isSubscribed = computed(() => {
  if (!store.selectedNode) return false
  return store.subscriptions.has(store.selectedNode.id)
})

function handleNodeClick(data: OPCUANode) {
  store.selectNode(data)
}

function handleSubscribe() {
  if (!store.selectedNode) return
  if (isSubscribed.value) {
    store.removeSubscription(store.selectedNode.id)
    ElMessage.success(`已取消订阅: ${store.selectedNode.name}`)
  } else {
    store.addSubscription(store.selectedNode.id)
    ElMessage.success(`已订阅: ${store.selectedNode.name}`)
  }
}

function handleReadValue() {
  if (!store.selectedNode) return
  ElMessage.success(`${store.selectedNode.name} = ${store.selectedNode.value} ${store.selectedNode.unit || ''}`)
}

function getNodeQualityClass(data: OPCUANode): string {
  if (data.type === 'Variable') {
    if (data.quality === 'Bad') return 'node-quality-bad'
    if (data.quality === 'Uncertain') return 'node-quality-uncertain'
    return 'node-quality-good'
  }
  const aggregatedQuality = store.getNodeAggregatedQuality(data.id)
  if (aggregatedQuality === 'Bad') return 'node-quality-bad'
  if (aggregatedQuality === 'Uncertain') return 'node-quality-uncertain'
  return ''
}

function getAbnormalCount(nodeId: string): number {
  return store.getNodeAbnormalCount(nodeId)
}

function getAggregatedQuality(nodeId: string): 'Good' | 'Bad' | 'Uncertain' {
  return store.getNodeAggregatedQuality(nodeId)
}
</script>

<style scoped>
.node-tree-container {
  height: 100%;
  overflow-y: auto;
  padding: 12px;
}

.tree-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.quality-stats-bar {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  padding: 8px;
  background: rgba(30, 41, 59, 0.6);
  border-radius: 6px;
  border: 1px solid rgba(71, 85, 105, 0.3);
}

.quality-stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1;
  justify-content: center;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
}

.quality-stat-item.quality-good {
  background: rgba(103, 194, 58, 0.1);
}

.quality-stat-item.quality-uncertain {
  background: rgba(230, 162, 60, 0.1);
}

.quality-stat-item.quality-bad {
  background: rgba(245, 108, 108, 0.1);
}

.stat-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.quality-good .stat-dot {
  background: #67c23a;
}

.quality-uncertain .stat-dot {
  background: #e6a23c;
}

.quality-bad .stat-dot {
  background: #f56c6c;
}

.stat-label {
  color: #94a3b8;
}

.stat-count {
  font-weight: bold;
  font-family: monospace;
}

.quality-good .stat-count {
  color: #67c23a;
}

.quality-uncertain .stat-count {
  color: #e6a23c;
}

.quality-bad .stat-count {
  color: #f56c6c;
}

.custom-tree-node {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  flex: 1;
  overflow: hidden;
  padding: 4px 6px;
  border-radius: 4px;
  margin: 2px 0;
  transition: all 0.2s ease;
}

.node-quality-good {
  background: rgba(103, 194, 58, 0.05);
}

.node-quality-uncertain {
  background: rgba(230, 162, 60, 0.1);
  border-left: 3px solid #e6a23c;
}

.node-quality-bad {
  background: rgba(245, 108, 108, 0.1);
  border-left: 3px solid #f56c6c;
  animation: pulse-bad 2s infinite;
}

@keyframes pulse-bad {
  0%, 100% {
    background: rgba(245, 108, 108, 0.1);
  }
  50% {
    background: rgba(245, 108, 108, 0.2);
  }
}

.node-label {
  white-space: nowrap;
}

.node-value {
  margin-left: auto;
  font-family: monospace;
  font-size: 12px;
  color: #67c23a;
  padding-left: 8px;
}

.node-detail-panel {
  padding: 8px 0;
}

:deep(.el-tree) {
  background: transparent !important;
  color: #e0e0e0 !important;
}

:deep(.el-tree-node__content:hover) {
  background: rgba(6, 182, 212, 0.1) !important;
}

:deep(.el-tree-node.is-current > .el-tree-node__content) {
  background: rgba(6, 182, 212, 0.2) !important;
}

:deep(.el-descriptions) {
  --el-descriptions-item-bordered-label-background: #1f2937;
}

:deep(.el-badge .el-badge__content) {
  font-size: 10px;
  height: 16px;
  line-height: 16px;
  padding: 0 4px;
}
</style>
