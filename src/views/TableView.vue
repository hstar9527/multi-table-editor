<template>
  <div class="table-view">
    <!-- 顶部导航栏 -->
    <AppHeader />

    <!-- 协同编辑状态指示器 -->
    <div class="collaboration-status" :class="collaborationStatus">
      <span v-if="collaborationStatus === 'connected'">协同编辑已连接</span>
      <span v-else-if="collaborationStatus === 'connecting'"
        >正在连接协同编辑...</span
      >
      <span v-else-if="collaborationStatus === 'failed'">协同编辑连接失败</span>
      <span v-else>协同编辑未连接</span>
    </div>

    <div class="main-content">
      <!-- 侧边栏 -->
      <AppSidebar />

      <!-- 主要内容区域 -->
      <main class="content">
        <!-- 视图标签 -->
        <!--        <ViewTabs />-->

        <!-- 工具栏 -->
        <TableToolbar />

        <!-- 表格容器 -->
        <TableContainer @performance-update="handlePerformanceUpdate" />
      </main>
    </div>

    <!-- 性能监控 -->
    <PerformanceMonitor
      ref="performanceMonitorRef"
      :total-records="totalRecords"
      :visible-records="visibleRecords"
    />

    <!-- 模态框 -->
    <FieldManagerModal
      v-if="showFieldManager"
      @close="showFieldManager = false"
    />
    <FilterModal v-if="showFilterModal" @close="showFilterModal = false" />
    <GroupModal v-if="showGroupModal" @close="showGroupModal = false" />
    <FormGeneratorModal
      v-if="showFormGenerator"
      @close="showFormGenerator = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, provide, onMounted } from "vue";
import { useTableStore } from "@/stores/table";
import AppHeader from "@/components/AppHeader.vue";
import AppSidebar from "@/components/AppSidebar.vue";
import ViewTabs from "@/components/ViewTabs.vue";
import TableToolbar from "@/components/TableToolbar.vue";
import TableContainer from "@/components/TableContainer.vue";
import PerformanceMonitor from "@/components/PerformanceMonitor.vue";
import FieldManagerModal from "@/components/modals/FieldManagerModal.vue";
import FilterModal from "@/components/modals/FilterModal.vue";
import GroupModal from "@/components/modals/GroupModal.vue";
import FormGeneratorModal from "@/components/modals/FormGeneratorModal.vue";

const tableStore = useTableStore();
const performanceMonitorRef = ref();

// 协同编辑状态
const collaborationStatus = ref("disconnected");

// 模态框状态
const showFieldManager = ref(false);
const showFilterModal = ref(false);
const showGroupModal = ref(false);
const showFormGenerator = ref(false);

// 性能相关计算属性
const totalRecords = computed(() => tableStore.records.length);
const visibleRecords = computed(() => {
  // 根据当前视口计算可见记录数
  const containerHeight = 600;
  const rowHeight = 48;
  return Math.ceil(containerHeight / rowHeight) + 10; // 加上overscan
});

// 处理性能更新
const handlePerformanceUpdate = () => {
  performanceMonitorRef.value?.measurePerformance();
};

// 初始化协同编辑
const initCollaboration = async () => {
  try {
    collaborationStatus.value = "connecting";
    const userId = `user-${Math.random().toString(36).substr(2, 9)}`;
    const success = await tableStore.initCollaboration(
      "ws://localhost:8080",
      userId,
    );
    if (success) {
      collaborationStatus.value = "connected";
      console.log("Collaboration initialized successfully");
    } else {
      collaborationStatus.value = "failed";
      console.error("Failed to initialize collaboration");
    }
  } catch (error) {
    collaborationStatus.value = "failed";
    console.error("Error initializing collaboration:", error);
  }
};

// 组件挂载时初始化协同编辑
onMounted(() => {
  initCollaboration();
});

// 提供给子组件使用
provide("showFieldManager", showFieldManager);
provide("showFilterModal", showFilterModal);
provide("showGroupModal", showGroupModal);
provide("showFormGenerator", showFormGenerator);
provide("collaborationStatus", collaborationStatus);
</script>

<style scoped>
.table-view {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
}

.collaboration-status {
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 500;
  text-align: center;
  border-bottom: 1px solid #e2e8f0;
}

.collaboration-status.connected {
  background-color: #dcfce7;
  color: #166534;
}

.collaboration-status.connecting {
  background-color: #fef3c7;
  color: #92400e;
}

.collaboration-status.failed {
  background-color: #fee2e2;
  color: #991b1b;
}

.collaboration-status.disconnected {
  background-color: #f1f5f9;
  color: #475569;
}

.main-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
