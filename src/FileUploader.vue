<template>
  <div class="file-uploader">
    <div
      v-if="drag"
      class="upload-container drag-container"
      @click="triggerFileInput"
      @drop.prevent="handleDrop"
      @dragover.prevent="handleDragOver"
      @dragleave.prevent="handleDragLeave"
      :class="{ 'drag-over': isDragOver }"
    >
      <input
        type="file"
        ref="fileInput"
        @change="handleFileChange"
        style="display: none"
        :accept="accept"
      />
      <div v-if="!file">
        <p>点击或拖拽文件到此处上传</p>
        <p class="sub-text">支持的文件类型：{{ subText }}</p>
      </div>
    </div>
    <template v-else>
      <input
        type="file"
        ref="fileInput"
        @change="handleFileChange"
        style="display: none"
        :accept="accept"
      />
      <button @click="triggerFileInput" class="upload-button">点击上传</button>
    </template>

    <Progress
      v-if="uploading"
      :progress="progress"
      v-bind="progressOption"
      :fileName="file.name"
    >
      <template #control>
        <div class="controls">
          <button @click="togglePause" class="control-btn">
            {{ isPaused ? '继续' : '暂停' }}
          </button>
          <button @click="stopUpload" class="control-btn stop">停止</button>
        </div>
      </template>
    </Progress>
    <FileList
      v-if="fileList && fileList.length > 0 && showFileList"
      :fileList="fileList"
      :listType="listType"
    />
  </div>
</template>

<script setup>
  import { ref, computed } from 'vue';
  import { formatSize, fileSlice, isImageFile } from './utils';
  import {
    chunkSwitch,
    stop,
    continueUpload,
    resetUploadState,
    isStopped,
  } from './controller';
  import FileList from './component/FileList.vue';
  import Message from './component/Message';
  import Progress from './component/Progreess.vue';

  const props = defineProps({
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
      default: 1024 * 1024 * 50,
    }, // 默认50MB
    accept: {
      type: String,
      default: '*',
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
    // 新增参数：列表类型
    listType: {
      type: String,
      default: 'text',
      validator: value => ['text', 'picture', 'picture-card'].includes(value),
    },
    // 新增参数：是否支持拖拽上传
    drag: {
      type: Boolean,
      default: true,
    },
    // 新增参数：自动上传
    autoUpload: {
      type: Boolean,
      default: true,
    },
  });

  const fileInput = ref(null);
  const file = ref(null);
  const uploading = ref(false);
  const progress = ref(0);
  const isPaused = ref(false);
  const isDragOver = ref(false);
  const uploadQueue = ref([]);

  // 扩展事件定义
  const emits = defineEmits([
    'before-upload', // 上传前
    'upload-start', // 开始上传
    'upload-progress', // 上传进度
    'upload-success', // 上传成功
    'upload-error', // 上传失败
    'upload-complete', // 上传完成（无论成功失败）
    'file-select', // 文件选择
    'file-remove', // 文件移除
    'upload-pause', // 上传暂停
    'upload-resume', // 上传恢复
    'upload-cancel', // 上传取消
  ]);

  const subText = computed(() =>
    props.accept === '*' ? '支持所有文件' : props.accept.replaceAll(',', ' ')
  );

  // 公共方法：手动触发文件选择
  const triggerFileInput = () => {
    fileInput.value.click();
  };

  // 公共方法：手动开始上传
  const startUpload = (fileToUpload = file.value) => {
    if (!fileToUpload) {
      console.warn('没有选择文件');
      return false;
    }
    uploadFileInChunks(fileToUpload);
    return true;
  };

  // 公共方法：暂停上传
  const pauseUpload = () => {
    if (uploading.value && !isPaused.value) {
      isPaused.value = true;
      chunkSwitch();
      emits('upload-pause', {
        file: file.value,
        progress: progress.value,
      });
      return true;
    }
    return false;
  };

  // 公共方法：恢复上传
  const resumeUpload = () => {
    if (uploading.value && isPaused.value) {
      isPaused.value = false;
      chunkSwitch();
      emits('upload-resume', {
        file: file.value,
        progress: progress.value,
      });
      return true;
    }
    return false;
  };

  // 公共方法：取消上传
  const cancelUpload = () => {
    if (uploading.value) {
      stop();
      uploading.value = false;
      progress.value = 0;
      emits('upload-cancel', {
        file: file.value,
      });
      clearInputFile();
      return true;
    }
    return false;
  };

  // 公共方法：清除文件
  const clearFiles = () => {
    file.value = null;
    uploadQueue.value = [];
    if (fileInput.value) {
      fileInput.value.value = '';
    }
  };

  // 公共方法：获取当前状态
  const getUploadStatus = () => {
    return {
      uploading: uploading.value,
      progress: progress.value,
      isPaused: isPaused.value,
      file: file.value,
      queueLength: uploadQueue.value.length,
    };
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

  const handleDragOver = () => {
    isDragOver.value = true;
  };

  const handleDragLeave = () => {
    isDragOver.value = false;
  };

  const validateAndProcessFile = selectedFile => {
    // 触发文件选择事件
    emits('file-select', {
      file: selectedFile,
      size: selectedFile.size,
      type: selectedFile.type,
    });

    // 检查文件大小
    if (selectedFile.size > props.maxSize) {
      const error = new Error(
        `文件过大，最大允许 ${formatSize(props.maxSize)}`
      );
      Message.error(error.message);
      emits('upload-error', {
        file: selectedFile,
        error,
        type: 'size-exceeded',
      });
      return;
    }

    // 触发上传前事件
    const beforeUploadResult = emits('before-upload', {
      file: selectedFile,
      size: selectedFile.size,
      type: selectedFile.type,
    });

    // 如果 before-upload 返回 false，则阻止上传
    if (beforeUploadResult === false) {
      return;
    }

    file.value = selectedFile;

    // 如果启用自动上传，则立即开始上传
    if (props.autoUpload) {
      uploadFileInChunks(selectedFile);
    }
  };

  const handleDrop = e => {
    isDragOver.value = false;
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      validateAndProcessFile(droppedFile);
    }
  };

  const handleFileChange = e => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      validateAndProcessFile(selectedFile);
    }
  };

  const togglePause = () => {
    if (isPaused.value) {
      resumeUpload();
    } else {
      pauseUpload();
    }
  };

  const stopUpload = () => {
    cancelUpload();
    Message.warning('上传已取消');
  };

  const uploadChunk = async (chunk, index, total) => {
    try {
      // 模拟上传延迟
      await new Promise(resolve => setTimeout(resolve, 300));

      // 这里可以添加实际的上传逻辑
      // const formData = new FormData()
      // formData.append('chunk', chunk)
      // formData.append('index', index)
      // formData.append('total', total)
      // formData.append('filename', file.value.name)
      // const response = await fetch('/upload', { method: 'POST', body: formData })
      // if (!response.ok) throw new Error('Upload failed')

      return true;
    } catch (error) {
      console.error('Chunk upload error:', error);
      throw error;
    }
  };

  const uploadFileInChunks = async fileToUpload => {
    try {
      uploading.value = true;
      progress.value = 0;
      isPaused.value = false;

      // 触发上传开始事件
      emits('upload-start', {
        file: fileToUpload,
        size: fileToUpload.size,
        type: fileToUpload.type,
      });

      // 重置上传状态
      resetUploadState();

      const chunks = fileSlice(fileToUpload);
      const totalChunks = chunks.length;
      let uploaded = 0;

      for (let i = 0; i < totalChunks; i++) {
        // 检查是否应该完全停止上传
        if (isStopped()) {
          console.log('上传已停止');
          break;
        }

        // 检查是否暂停
        if (isPaused.value) {
          await new Promise(resolve => {
            continueUpload(() => {
              isPaused.value = false;
              resolve();
            });
          });
        }

        // 再次检查是否应该停止
        if (isStopped()) {
          console.log('上传已停止');
          break;
        }

        await uploadChunk(chunks[i], i, totalChunks);
        uploaded++;
        progress.value = Math.floor((uploaded / totalChunks) * 100);

        // 触发上传进度事件
        emits('upload-progress', {
          file: fileToUpload,
          progress: progress.value,
          loaded: uploaded,
          total: totalChunks,
          chunk: {
            index: i,
            data: chunks[i],
          },
        });
      }

      // 只有在没有停止的情况下才显示上传完成
      if (!isStopped()) {
        uploading.value = false;
        Message.success('上传完成！');

        // 将上传完成的文件添加到已上传文件列表
        const filePreview = isImageFile(fileToUpload.type)
          ? URL.createObjectURL(fileToUpload)
          : null;
        const uploadedFile = {
          name: fileToUpload.name,
          size: fileToUpload.size,
          type: fileToUpload.type,
          date: new Date().toISOString(),
          preview: filePreview,
          file: fileToUpload,
        };

        props.fileList.push(uploadedFile);

        // 触发上传成功事件
        emits('upload-success', {
          file: fileToUpload,
          response: uploadedFile,
          progress: 100,
        });
      }

      // 如果已停止，则不执行后续操作
      if (isStopped()) {
        uploading.value = false;
      }

      // 清空当前选择的文件
      clearInputFile();

      // 触发上传完成事件（无论成功失败）
      emits('upload-complete', {
        file: fileToUpload,
        success: !isStopped(),
        progress: progress.value,
      });
    } catch (err) {
      console.error('Upload error:', err);
      uploading.value = false;
      Message.error('上传失败: ' + (err.message || '未知错误'));

      // 触发上传失败事件
      emits('upload-error', {
        file: fileToUpload,
        error: err,
        type: 'upload-failed',
        progress: progress.value,
      });

      // 触发上传完成事件
      emits('upload-complete', {
        file: fileToUpload,
        success: false,
        error: err,
        progress: progress.value,
      });

      clearInputFile();
    }
  };

  // 清空当前选择的文件
  function clearInputFile() {
    file.value = null;
    if (fileInput.value) {
      fileInput.value.value = '';
    }
  }
</script>

<style scoped lang="scss">
  $primary-color: #2196f3;
  $danger-color: #f44336;
  $hover-primary: #0b7dda;
  $hover-danger: #d32f2f;
  $border-color: #ccc;
  $background-hover: rgba(33, 150, 243, 0.05);
  $background-drag: rgba(33, 150, 243, 0.1);

  .file-uploader {
    font-family: Arial, sans-serif;
  }

  .upload-container {
    border: 2px dashed $border-color;
    border-radius: 8px;
    padding: 30px;
    text-align: center;
    margin-bottom: 20px;
    transition: all 0.3s ease;

    &.drag-container {
      cursor: pointer;

      &:hover {
        border-color: $primary-color;
        background-color: $background-hover;
      }
    }

    &.button-container {
      border-style: solid;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
  }

  .upload-button {
    padding: 10px 20px;
    background-color: $primary-color;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    transition: background-color 0.3s;

    &:hover {
      background-color: $hover-primary;
    }
  }

  .selected-file {
    margin-top: 10px;
    font-weight: bold;
  }

  .drag-over {
    border-color: $primary-color;
    background-color: $background-drag;
  }

  .sub-text {
    font-size: 0.8em;
    color: #666;
    margin-top: 8px;
  }

  .complete-message {
    margin-top: 20px;
    padding: 10px;
    background-color: #dff0d8;
    color: #3c763d;
    border-radius: 4px;
    text-align: center;
  }

  .error-message {
    margin-top: 20px;
    padding: 10px;
    background-color: #f2dede;
    color: #a94442;
    border-radius: 4px;
    text-align: center;
  }
</style>
