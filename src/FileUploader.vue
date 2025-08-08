<template>
  <div class="file-uploader">
    <!-- 上传区域组件 -->
    <UploadArea
      :drag="drag"
      :accept="accept"
      :isDragOver="isDragOver"
      :file="file"
      @file-change="handleFileChange"
      @drag-over="handleDragOver"
      @drag-leave="handleDragLeave"
      @drop="handleDrop"
      @trigger-input="triggerFileInput"
      @upload-success="handleUploadSuccess"
      @upload-error="handleUploadError"
      @upload-cancel="handleUploadCancel"
    />

    <!-- 进度条组件 -->
    <UploadProgress
      v-if="uploading"
      :progress="progress"
      :fileName="file?.name"
      :isPaused="isPaused"
      :metrics="uploadMetrics"
    >
      <template #control>
        <div class="controls">
          <button class="control-btn" @click="togglePause">
            {{ isPaused ? '继续' : '暂停' }}
          </button>
          <button class="control-btn stop" @click="stopUpload">取消</button>
        </div>
      </template>
    </UploadProgress>
    <!-- 文件列表组件 -->
    <FileList
      v-if="showFileList && fileList.length > 0"
      :fileList="fileList"
      :listType="listType"
      @remove-file="handleRemoveFile"
    />
  </div>
</template>

<script setup>
  import { onMounted, onUnmounted } from 'vue';
  import { useFileUpload } from './composables/useFileUpload';
  import { useDragAndDrop } from './composables/useDragAndDrop';
  import UploadArea from './components/UploadArea.vue';
  import UploadProgress from './components/UploadProgress.vue';
  import FileList from './components/FileList.vue';
  import Message from './components/Message/index.js'; // 导入Message组件

  const props = defineProps({
    // 基础配置
    fileList: {
      type: Array,
      default: () => [],
    },
    showFileList: {
      type: Boolean,
      default: true,
    },
    maxSize: {
      type: Number,
      default: 52428800, // 50MB
    },
    accept: {
      type: String,
      default: '*',
    },
    chunkSize: {
      type: Number,
      default: 1024 * 1024, // 1MB
    },

    // UI 配置
    drag: {
      type: Boolean,
      default: true,
    },
    listType: {
      type: String,
      default: 'text',
      validator: value => ['text', 'picture', 'picture-card'].includes(value),
    },
    progressOption: {
      type: Object,
      default: () => ({
        showText: true,
        strokeWidth: 10,
        color: '#4caf50',
        backgroundColor: '#e0e0e0',
      }),
    },

    // 上传行为配置
    autoUpload: {
      type: Boolean,
      default: true,
    },
    beforeUpload: {
      type: Function,
      default: null,
    },

    // Mock 上传配置
    mockUpload: {
      type: Boolean,
      default: false,
    },

    // 真实上传配置
    uploadUrl: {
      type: String,
      default: '/upload',
    },
    method: {
      type: String,
      default: 'POST',
      validator: value => ['POST', 'PUT', 'PATCH'].includes(value),
    },
    headers: {
      type: Object,
      default: () => ({}),
    },
    token: {
      type: String,
      default: '',
    },
    tokenType: {
      type: String,
      default: 'Bearer',
    },
    uploadParams: {
      type: Object,
      default: () => ({}),
    },
    timeout: {
      type: Number,
      default: 30000, // 30秒
    },
    withCredentials: {
      type: Boolean,
      default: false,
    },
    customUpload: {
      type: Function,
      default: null,
    },
  });

  const emits = defineEmits([
    // 文件选择相关
    'file-select',
    'file-remove',

    // 上传生命周期事件
    'before-upload',
    'upload-start',
    'upload-progress',
    'upload-success',
    'upload-error',
    'upload-complete',

    // 上传控制事件
    'upload-pause',
    'upload-resume',
    'upload-cancel',
  ]);

  // 使用组合式函数
  const {
    file,
    fileList,
    uploading,
    progress,
    isPaused,
    uploadMetrics, // 添加这一行
    processFile,
    startUpload,
    pauseUpload,
    resumeUpload,
    cancelUpload,
    clearFiles,
    removeFile,
    getUploadStatus,
    triggerFileInput,
    // Object URL 生命周期管理方法
    revokeObjectUrlByFile,
    revokeObjectUrlById,
    getObjectUrlStats,
    cleanupExpiredUrls,
  } = useFileUpload(props, emits);

  // Object URL 定时清理机制
  let cleanupTimer = null;

  onMounted(() => {
    // 每10分钟清理一次过期的Object URL（超过30分钟的）
    cleanupTimer = setInterval(
      () => {
        const cleanedCount = cleanupExpiredUrls(30 * 60 * 1000); // 30分钟
        if (cleanedCount > 0) {
          console.log(`[FileUploader] 清理了 ${cleanedCount} 个过期的 Object URL`);
        }
      },
      10 * 60 * 1000
    ); // 10分钟间隔
  });

  onUnmounted(() => {
    if (cleanupTimer) {
      clearInterval(cleanupTimer);
    }
  });

  // Add event handlers separately
  const handleUploadSuccess = data => {
    Message.success(`文件 "${data.file.name}" 上传成功！`);
    emits('upload-success', data);
  };

  const handleUploadError = data => {
    Message.error(`文件 "${data.file.name}" 上传失败：${data.error.message || '未知错误'}`);
    emits('upload-error', data);
  };

  const handleUploadCancel = data => {
    Message.warning(`文件 "${data.file.name}" 上传已取消`);
    emits('upload-cancel', data);
  };

  const { isDragOver, handleDragOver, handleDragLeave, handleDrop } = useDragAndDrop(processFile);

  // 简化的事件处理
  const handleFileChange = e => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
  };

  const togglePause = () => {
    isPaused.value ? resumeUpload() : pauseUpload();
  };

  const stopUpload = () => {
    cancelUpload();
  };

  // 暴露公共方法
  defineExpose({
    triggerFileInput,
    startUpload,
    pauseUpload,
    resumeUpload,
    cancelUpload,
    clearFiles,
    getUploadStatus,
  });

  // 处理文件删除
  const handleRemoveFile = index => {
    removeFile(index);
  };
</script>
