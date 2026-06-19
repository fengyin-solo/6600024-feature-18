<template>
  <div class="quality-panel">
    <div class="quality-panel-header">
      <h3 class="text-lg font-bold text-red-400 flex items-center gap-2">
        <el-icon><Warning /></el-icon>
        质量异常监控
      </h3>
      <el-badge
        v-if="store.abnormalQualityCount > 0"
        :value="store.abnormalQualityCount"
        type="danger"
        :max="99"
      />
    </div>

    <div v-if="store.abnormalQualityCount === 0" class="quality-all-good">
      <el-icon :size="48" class="text-green-400"><CircleCheckFilled /></el-icon>
      <p class="text-green-400 mt-2">所有节点质量正常</p>
    </div>

    <div v-else class="quality-abnormal-content">
      <div class="quality-group">
        <div
          v-for="quality in ['Bad', 'Uncertain'] as const"
          :key="quality"
          class="quality-group-item"
          v-show="(store.nodesByQuality[quality]?.length ?? 0) > 0"
        >
          <div class="quality-group-header" :class="`quality-${quality.toLowerCase()}`">
            <span class="quality-group-dot"></span>
            <span class="quality-group-title">{{ getQualityLabel(quality) }}</span>
            <el-tag :type="quality === 'Bad' ? 'danger' : 'warning'" size="small">
              {{ store.nodesByQuality[quality]?.length ?? 0 }} 个
            </el-tag>
          </div>

          <div class="quality-node-list">
            <div
              v-for="node in store.nodesByQuality[quality] ?? []"
              :key="node.id"
              class="quality-node-item"
              :class="`quality-node-${quality.toLowerCase()}`"
              @click="handleNodeClick(node)"
            >
              <div class="quality-node-info">
                <div class="quality-node-name">{{ node.name }}</div>
                <div class="quality-node-meta">
                  <el-tag size="small" effect="dark" :type="quality === 'Bad' ? 'danger' : 'warning'">
                    {{ node.quality }}
                  </el-tag>
                  <span class="quality-node-id">{{ node.nodeId }}</span>
                </div>
              </div>
              <div class="quality-node-value" v-if="node.value !== undefined">
                <span class="value-text">{{ node.value }}</span>
                <span class="value-unit" v-if="node.unit">{{ node.unit }}</span>
              </div>
              <el-icon class="quality-node-arrow"><ArrowRight /></el-icon>
            </div>
          </div>
        </div>
      </div>

      <div class="quality-summary-footer">
        <div class="summary-row">
          <span class="summary-label">受影响节点占比</span>
          <span class="summary-value text-orange-400">
            {{ (store.totalVariableNodes ?? 0) > 0 ? (((store.abnormalQualityCount ?? 0) / (store.totalVariableNodes ?? 1)) * 100).toFixed(1) : 0 }}%
          </span>
        </div>
        <el-progress
          :percentage="(store.totalVariableNodes ?? 0) > 0 ? Math.round(((store.abnormalQualityCount ?? 0) / (store.totalVariableNodes ?? 1)) * 100) : 0"
          :stroke-width="6"
          color="#f97316"
          show-text="false"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Warning, CircleCheckFilled, ArrowRight } from '@element-plus/icons-vue'
import { useOpcuaStore } from '../store/opcua'
import type { OPCUANode } from '../types'

const store = useOpcuaStore()

function getQualityLabel(quality: string): string {
  switch (quality) {
    case 'Bad': return '质量异常'
    case 'Uncertain': return '质量不确定'
    default: return quality
  }
}

function handleNodeClick(node: OPCUANode) {
  store.selectNode(node)
}
</script>

<style scoped>
.quality-panel {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 45%;
  overflow-y: auto;
}

.quality-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.quality-all-good {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(103, 194, 58, 0.05);
  border-radius: 8px;
  border: 1px solid rgba(103, 194, 58, 0.2);
}

.quality-abnormal-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.quality-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quality-group-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.quality-group-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
}

.quality-group-header.quality-bad {
  background: rgba(245, 108, 108, 0.1);
  color: #f56c6c;
}

.quality-group-header.quality-uncertain {
  background: rgba(230, 162, 60, 0.1);
  color: #e6a23c;
}

.quality-group-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.quality-bad .quality-group-dot {
  background: #f56c6c;
  box-shadow: 0 0 6px rgba(245, 108, 108, 0.6);
}

.quality-uncertain .quality-group-dot {
  background: #e6a23c;
  box-shadow: 0 0 6px rgba(230, 162, 60, 0.6);
}

.quality-group-title {
  flex: 1;
}

.quality-node-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.quality-node-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: rgba(30, 41, 59, 0.8);
  border: 1px solid rgba(71, 85, 105, 0.3);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  border-left: 3px solid transparent;
}

.quality-node-item:hover {
  background: rgba(30, 41, 59, 1);
  transform: translateX(2px);
}

.quality-node-item.quality-node-bad {
  border-left-color: #f56c6c;
  background: rgba(245, 108, 108, 0.05);
}

.quality-node-item.quality-node-uncertain {
  border-left-color: #e6a23c;
  background: rgba(230, 162, 60, 0.05);
}

.quality-node-info {
  flex: 1;
  min-width: 0;
}

.quality-node-name {
  font-size: 13px;
  font-weight: 500;
  color: #e0e0e0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.quality-node-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
}

.quality-node-id {
  font-size: 10px;
  color: #64748b;
  font-family: monospace;
}

.quality-node-value {
  display: flex;
  align-items: baseline;
  gap: 2px;
}

.value-text {
  font-size: 14px;
  font-weight: bold;
  font-family: monospace;
  color: #94a3b8;
}

.value-unit {
  font-size: 10px;
  color: #64748b;
}

.quality-node-arrow {
  color: #64748b;
  font-size: 14px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.quality-node-item:hover .quality-node-arrow {
  opacity: 1;
}

.quality-summary-footer {
  padding: 10px;
  background: rgba(30, 41, 59, 0.6);
  border-radius: 6px;
  border: 1px solid rgba(71, 85, 105, 0.3);
}

.summary-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.summary-label {
  font-size: 12px;
  color: #94a3b8;
}

.summary-value {
  font-size: 14px;
  font-weight: bold;
  font-family: monospace;
}
</style>
