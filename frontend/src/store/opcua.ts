import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { OPCUANode, DataValue, AlarmEvent, SubscriptionConfig } from '../types'

export const useOpcuaStore = defineStore('opcua', () => {
  // 状态
  const nodeTree = ref<OPCUANode[]>([])
  const selectedNode = ref<OPCUANode | null>(null)
  const subscriptions = ref<Map<string, SubscriptionConfig>>(new Map())
  const alarms = ref<AlarmEvent[]>([])
  const realTimeData = ref<Map<string, DataValue>>(new Map())
  const isConnected = ref(false)
  const dataHistory = ref<Map<string, Array<{ timestamp: number; value: number }>>>(new Map())

  // 立即初始化节点树，确保首屏有数据
  initNodeTree()

  // 初始化模拟节点树
  function initNodeTree() {
    nodeTree.value = [
      {
        id: 'server',
        name: 'Server',
        nodeId: 'ns=0;i=2253',
        type: 'Object',
        description: 'OPC-UA 服务器根节点',
        children: [
          {
            id: 'objects',
            name: 'Objects',
            nodeId: 'ns=0;i=85',
            type: 'Object',
            description: '对象文件夹',
            children: [
              {
                id: 'plc_area1',
                name: 'PLC_Area1',
                nodeId: 'ns=2;i=1001',
                type: 'Object',
                description: '1号生产区域 PLC',
                children: [
                  {
                    id: 'temp_sensor',
                    name: 'Temperature_Sensor',
                    nodeId: 'ns=2;i=1002',
                    type: 'Variable',
                    dataType: 'Double',
                    value: 25.6,
                    unit: '°C',
                    quality: 'Good',
                    description: '温度传感器'
                  },
                  {
                    id: 'pressure_transmitter',
                    name: 'Pressure_Transmitter',
                    nodeId: 'ns=2;i=1003',
                    type: 'Variable',
                    dataType: 'Double',
                    value: 3.45,
                    unit: 'MPa',
                    quality: 'Good',
                    description: '压力变送器'
                  },
                  {
                    id: 'pump_status',
                    name: 'Pump_Status',
                    nodeId: 'ns=2;i=1004',
                    type: 'Variable',
                    dataType: 'Boolean',
                    value: true,
                    quality: 'Good',
                    description: '泵运行状态'
                  }
                ]
              },
              {
                id: 'plc_area2',
                name: 'PLC_Area2',
                nodeId: 'ns=2;i=2001',
                type: 'Object',
                description: '2号生产区域 PLC',
                children: [
                  {
                    id: 'flow_meter',
                    name: 'Flow_Meter',
                    nodeId: 'ns=2;i=2002',
                    type: 'Variable',
                    dataType: 'Double',
                    value: 156.7,
                    unit: 'L/min',
                    quality: 'Good',
                    description: '流量计'
                  },
                  {
                    id: 'valve_position',
                    name: 'Valve_Position',
                    nodeId: 'ns=2;i=2003',
                    type: 'Variable',
                    dataType: 'Double',
                    value: 75,
                    unit: '%',
                    quality: 'Good',
                    description: '阀门开度'
                  },
                  {
                    id: 'motor_speed',
                    name: 'Motor_Speed',
                    nodeId: 'ns=2;i=2004',
                    type: 'Variable',
                    dataType: 'Int32',
                    value: 1480,
                    unit: 'RPM',
                    quality: 'Good',
                    description: '电机转速'
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }

  // 模拟实时数据更新
  function simulateDataUpdate() {
    const nodes = getAllVariableNodes()
    nodes.forEach(node => {
      const currentValue = realTimeData.value.get(node.id)?.value ?? node.value
      
      let newValue: number | boolean | string
      if (node.dataType === 'Double') {
        const numVal = typeof currentValue === 'number' ? currentValue : parseFloat(String(currentValue))
        const variation = (Math.random() - 0.5) * 2
        newValue = Math.round((numVal + variation) * 100) / 100
      } else if (node.dataType === 'Int32') {
        const numVal = typeof currentValue === 'number' ? currentValue : parseInt(String(currentValue))
        const variation = Math.floor((Math.random() - 0.5) * 10)
        newValue = numVal + variation
      } else if (node.dataType === 'Boolean') {
        newValue = Math.random() > 0.95 ? !currentValue : currentValue
      } else {
        newValue = currentValue
      }

      const rand = Math.random()
      let quality: 'Good' | 'Bad' | 'Uncertain' = 'Good'
      if (rand > 0.98) {
        quality = 'Bad'
      } else if (rand > 0.94) {
        quality = 'Uncertain'
      }

      const dataValue: DataValue = {
        nodeId: node.nodeId,
        value: newValue,
        quality,
        timestamp: Date.now(),
        sourceTimestamp: Date.now(),
        serverTimestamp: Date.now()
      }

      realTimeData.value.set(node.id, dataValue)
      node.value = newValue
      node.quality = dataValue.quality

      // 记录历史数据
      const history = dataHistory.value.get(node.id) || []
      history.push({ timestamp: Date.now(), value: typeof newValue === 'number' ? newValue : 0 })
      if (history.length > 100) history.shift()
      dataHistory.value.set(node.id, history)

      // 检查报警条件
      checkAlarms(node, newValue)
    })
  }

  // 检查报警
  function checkAlarms(node: OPCUANode, value: number | boolean | string) {
    if (node.id === 'temp_sensor' && typeof value === 'number' && value > 28) {
      addAlarm({
        nodeId: node.nodeId,
        nodeName: node.name,
        severity: 'High',
        message: `温度过高: ${value}°C (阈值: 28°C)`,
        value,
        threshold: 28
      })
    }
    if (node.id === 'pressure_transmitter' && typeof value === 'number' && value > 4.0) {
      addAlarm({
        nodeId: node.nodeId,
        nodeName: node.name,
        severity: 'Critical',
        message: `压力超限: ${value} MPa (阈值: 4.0 MPa)`,
        value,
        threshold: 4.0
      })
    }
    if (node.id === 'motor_speed' && typeof value === 'number' && value > 1550) {
      addAlarm({
        nodeId: node.nodeId,
        nodeName: node.name,
        severity: 'Medium',
        message: `电机转速偏高: ${value} RPM (阈值: 1550 RPM)`,
        value,
        threshold: 1550
      })
    }
  }

  // 添加报警
  function addAlarm(alarm: Omit<AlarmEvent, 'id' | 'timestamp' | 'acknowledged'>) {
    const newAlarm: AlarmEvent = {
      ...alarm,
      id: `alarm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      acknowledged: false
    }
    alarms.value.unshift(newAlarm)
    if (alarms.value.length > 50) alarms.value.pop()
  }

  // 获取所有变量节点
  function getAllVariableNodes(): OPCUANode[] {
    const variables: OPCUANode[] = []
    function traverse(nodes: OPCUANode[]) {
      nodes.forEach(node => {
        if (node.type === 'Variable') {
          variables.push(node)
        }
        if (node.children) {
          traverse(node.children)
        }
      })
    }
    traverse(nodeTree.value)
    return variables
  }

  // 选择节点
  function selectNode(node: OPCUANode) {
    selectedNode.value = node
  }

  // 添加订阅
  function addSubscription(nodeId: string, config: Partial<SubscriptionConfig> = {}) {
    const subscription: SubscriptionConfig = {
      nodeId,
      publishingInterval: config.publishingInterval || 1000,
      samplingInterval: config.samplingInterval || 500,
      queueSize: config.queueSize || 10,
      discardOldest: config.discardOldest ?? true,
      enabled: true
    }
    subscriptions.value.set(nodeId, subscription)
  }

  // 移除订阅
  function removeSubscription(nodeId: string) {
    subscriptions.value.delete(nodeId)
  }

  // 确认报警
  function acknowledgeAlarm(alarmId: string) {
    const alarm = alarms.value.find(a => a.id === alarmId)
    if (alarm) {
      alarm.acknowledged = true
    }
  }

  // 清空报警
  function clearAlarms() {
    alarms.value = []
  }

  // 连接模拟
  function connect() {
    isConnected.value = true
    // 节点树已在 store 初始化时创建，此处不再重置
    if (nodeTree.value.length === 0) {
      initNodeTree()
    }
  }

  // 断开连接
  function disconnect() {
    isConnected.value = false
  }

  // 计算属性
  const activeAlarmsCount = computed(() => alarms.value.filter((a: AlarmEvent) => !a.acknowledged).length)
  const criticalAlarmsCount = computed(() => alarms.value.filter((a: AlarmEvent) => a.severity === 'Critical' && !a.acknowledged).length)

  // 质量统计计算属性
  const allVariableNodes = computed(() => getAllVariableNodes())
  const goodQualityCount = computed(() => allVariableNodes.value.filter((n: OPCUANode) => n.quality === 'Good').length)
  const badQualityCount = computed(() => allVariableNodes.value.filter((n: OPCUANode) => n.quality === 'Bad').length)
  const uncertainQualityCount = computed(() => allVariableNodes.value.filter((n: OPCUANode) => n.quality === 'Uncertain').length)
  const totalVariableNodes = computed(() => allVariableNodes.value.length)
  const abnormalQualityCount = computed(() => badQualityCount.value + uncertainQualityCount.value)

  // 质量异常节点列表
  const abnormalQualityNodes = computed(() => allVariableNodes.value.filter((n: OPCUANode) => n.quality !== 'Good'))

  // 按质量状态分组的节点
  const nodesByQuality = computed<Record<'Good' | 'Bad' | 'Uncertain', OPCUANode[]>>(() => ({
    Good: allVariableNodes.value.filter((n: OPCUANode) => n.quality === 'Good'),
    Bad: allVariableNodes.value.filter((n: OPCUANode) => n.quality === 'Bad'),
    Uncertain: allVariableNodes.value.filter((n: OPCUANode) => n.quality === 'Uncertain')
  }))

  // 获取节点及其子节点的质量异常统计（用于父节点显示）
  function getNodeAbnormalCount(nodeId: string): number {
    const node = findNodeById(nodeId)
    if (!node) return 0
    let count = 0
    function traverse(n: OPCUANode) {
      if (n.type === 'Variable' && n.quality !== 'Good') {
        count++
      }
      if (n.children) {
        n.children.forEach(traverse)
      }
    }
    traverse(node)
    return count
  }

  function findNodeById(id: string): OPCUANode | null {
    function search(nodes: OPCUANode[]): OPCUANode | null {
      for (const node of nodes) {
        if (node.id === id) return node
        if (node.children) {
          const found = search(node.children)
          if (found) return found
        }
      }
      return null
    }
    return search(nodeTree.value)
  }

  // 获取节点的质量状态（用于父节点聚合显示）
  function getNodeAggregatedQuality(nodeId: string): 'Good' | 'Bad' | 'Uncertain' {
    const node = findNodeById(nodeId)
    if (!node) return 'Good'
    if (node.type === 'Variable') {
      return node.quality || 'Good'
    }
    let hasUncertain = false
    let hasBad = false
    function traverse(n: OPCUANode) {
      if (n.type === 'Variable') {
        if (n.quality === 'Bad') hasBad = true
        else if (n.quality === 'Uncertain') hasUncertain = true
      }
      if (n.children) {
        n.children.forEach(traverse)
      }
    }
    traverse(node)
    if (hasBad) return 'Bad'
    if (hasUncertain) return 'Uncertain'
    return 'Good'
  }

  return {
    // 状态
    nodeTree,
    selectedNode,
    subscriptions,
    alarms,
    realTimeData,
    isConnected,
    dataHistory,
    // 方法
    initNodeTree,
    simulateDataUpdate,
    selectNode,
    addSubscription,
    removeSubscription,
    acknowledgeAlarm,
    clearAlarms,
    connect,
    disconnect,
    getAllVariableNodes,
    getNodeAbnormalCount,
    getNodeAggregatedQuality,
    // 计算属性
    activeAlarmsCount,
    criticalAlarmsCount,
    allVariableNodes,
    goodQualityCount,
    badQualityCount,
    uncertainQualityCount,
    totalVariableNodes,
    abnormalQualityCount,
    abnormalQualityNodes,
    nodesByQuality
  }
})
