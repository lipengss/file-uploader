import { ref, computed, onUnmounted } from 'vue';
import { formatSize, fileSlice } from '../utils';
import { UploadService } from '../services/uploadService';
import { MockUploadService } from '../services/mockUploadService';

// 配置常量
const UPLOAD_CONFIG = {
  SUCCESS_DELAY: 500,
  COMPLETE_DELAY: 800,
  MAX_RETRY_ATTEMPTS: 3,
  RETRY_DELAY_BASE: 1000,
  MAX_CONCURRENT_CHUNKS: 3,
};

export function useFileUpload(props, emits) {
  // Handle both function and object forms of emits
  const emit =
    typeof emits === 'function'
      ? emits
      : (event, data) => {
          if (emits[event]) {
            emits[event](data);
          }
        };

  // 状态管理 - 每个实例独立
  const uploadState = ref({
    paused: false,
    stopped: false,
    continueCallback: null,
  });

  const file = ref(null);
  const uploading = ref(false);
  const progress = ref(0);
  const isPaused = ref(false);
  const uploadQueue = ref([]);
  // Remove this line - fileInputRef is already passed as parameter
  // const fileInputRef = ref(null);
  const currentUploadService = ref(null);
  const uploadAbortController = ref(null);

  // 性能监控
  const uploadMetrics = ref({
    startTime: null,
    uploadSpeed: 0,
    estimatedTimeRemaining: 0,
    retryCount: 0,
  });

  // Object URL 生命周期管理 - 精细化内存管理
  const objectUrlMap = new Map(); // 文件ID到URL的映射
  const urlToFileMap = new Map(); // URL到文件信息的反向映射

  // 生成文件唯一标识
  const generateFileId = file => {
    return `${file.name}_${file.size}_${file.lastModified || Date.now()}`;
  };

  const createObjectUrl = file => {
    const fileId = generateFileId(file);

    // 如果已存在相同文件的URL，直接返回
    if (objectUrlMap.has(fileId)) {
      return objectUrlMap.get(fileId);
    }

    const url = URL.createObjectURL(file);
    objectUrlMap.set(fileId, url);
    urlToFileMap.set(url, { fileId, file, createdAt: Date.now() });

    return url;
  };

  const revokeObjectUrl = url => {
    if (urlToFileMap.has(url)) {
      const { fileId } = urlToFileMap.get(url);
      URL.revokeObjectURL(url);
      objectUrlMap.delete(fileId);
      urlToFileMap.delete(url);
    }
  };

  // 根据文件信息释放对应的Object URL
  const revokeObjectUrlByFile = file => {
    const fileId = generateFileId(file);
    const url = objectUrlMap.get(fileId);
    if (url) {
      revokeObjectUrl(url);
    }
  };

  // 根据文件ID释放Object URL
  const revokeObjectUrlById = fileId => {
    const url = objectUrlMap.get(fileId);
    if (url) {
      revokeObjectUrl(url);
    }
  };

  const revokeAllObjectUrls = () => {
    urlToFileMap.forEach((_, url) => {
      URL.revokeObjectURL(url);
    });
    objectUrlMap.clear();
    urlToFileMap.clear();
  };

  // 获取Object URL统计信息（用于调试和监控）
  const getObjectUrlStats = () => {
    return {
      totalUrls: objectUrlMap.size,
      urls: Array.from(urlToFileMap.entries()).map(([url, info]) => ({
        url,
        fileName: info.file.name,
        fileSize: info.file.size,
        createdAt: info.createdAt,
        ageInMs: Date.now() - info.createdAt,
      })),
    };
  };

  // 清理超时的Object URL（可选的内存保护机制）
  const cleanupExpiredUrls = (maxAgeMs = 30 * 60 * 1000) => {
    // 默认30分钟
    const now = Date.now();
    const expiredUrls = [];

    urlToFileMap.forEach((info, url) => {
      if (now - info.createdAt > maxAgeMs) {
        expiredUrls.push(url);
      }
    });

    expiredUrls.forEach(url => revokeObjectUrl(url));
    return expiredUrls.length;
  };

  // 添加文件列表管理
  const managedFileList = ref([...props.fileList]);

  // 计算属性：合并外部传入的文件列表和内部管理的文件列表
  const fileList = computed(() => {
    const externalFiles = props.fileList || [];
    const internalFiles = managedFileList.value || [];

    // 合并并去重（基于文件名和大小）
    const allFiles = [...externalFiles];
    internalFiles.forEach(internalFile => {
      const exists = externalFiles.some(
        externalFile =>
          externalFile.name === internalFile.name && externalFile.size === internalFile.size
      );
      if (!exists) {
        allFiles.push(internalFile);
      }
    });

    return allFiles;
  });

  // 文件验证逻辑 - 增强版
  const validateFile = selectedFile => {
    const errors = [];

    // 大小验证
    if (selectedFile.size > props.maxSize) {
      errors.push({
        type: 'size-exceeded',
        message: `文件过大，最大允许 ${formatSize(props.maxSize)}，当前文件 ${formatSize(selectedFile.size)}`,
      });
    }

    // 类型验证
    if (props.accept !== '*') {
      const acceptTypes = props.accept.split(',').map(type => type.trim());
      const isValidType = acceptTypes.some(type => {
        if (type.startsWith('.')) {
          return selectedFile.name.toLowerCase().endsWith(type.toLowerCase());
        }
        return selectedFile.type.includes(type.replace('*', ''));
      });

      if (!isValidType) {
        errors.push({
          type: 'type-invalid',
          message: `文件类型不支持，支持的类型：${props.accept}`,
        });
      }
    }

    // 文件名验证
    if (selectedFile.name.length > 255) {
      errors.push({
        type: 'name-too-long',
        message: '文件名过长，最大支持255个字符',
      });
    }

    if (errors.length > 0) {
      emit('upload-error', {
        file: selectedFile,
        errors,
        type: 'validation-failed',
      });
      return false;
    }

    return true;
  };

  // 动态分片大小计算
  const calculateOptimalChunkSize = fileSize => {
    if (fileSize < 10 * 1024 * 1024) {
      // < 10MB
      return 512 * 1024; // 512KB
    } else if (fileSize < 100 * 1024 * 1024) {
      // < 100MB
      return 1024 * 1024; // 1MB
    } else if (fileSize < 1024 * 1024 * 1024) {
      // < 1GB
      return 2 * 1024 * 1024; // 2MB
    } else {
      return 4 * 1024 * 1024; // 4MB
    }
  };

  // 指数退避重试逻辑
  const retryWithBackoff = async (fn, maxAttempts = UPLOAD_CONFIG.MAX_RETRY_ATTEMPTS) => {
    let lastError;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        uploadMetrics.value.retryCount++;

        if (attempt < maxAttempts - 1) {
          const delay = UPLOAD_CONFIG.RETRY_DELAY_BASE * Math.pow(2, attempt);
          console.log(`上传失败，${delay}ms后重试 (${attempt + 1}/${maxAttempts})`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError;
  };

  // 并发控制队列
  class ConcurrentQueue {
    constructor(maxConcurrent = UPLOAD_CONFIG.MAX_CONCURRENT_CHUNKS) {
      this.maxConcurrent = maxConcurrent;
      this.running = 0;
      this.queue = [];
    }

    async add(task) {
      return new Promise((resolve, reject) => {
        this.queue.push({ task, resolve, reject });
        this.process();
      });
    }

    async process() {
      if (this.running >= this.maxConcurrent || this.queue.length === 0) {
        return;
      }

      this.running++;
      const { task, resolve, reject } = this.queue.shift();

      try {
        const result = await task();
        resolve(result);
      } catch (error) {
        reject(error);
      } finally {
        this.running--;
        this.process();
      }
    }
  }

  const uploadQueue_concurrent = new ConcurrentQueue();

  // 处理文件选择
  const processFile = async selectedFile => {
    if (!validateFile(selectedFile)) return false;
    file.value = selectedFile;
    emit('file-select', { file: selectedFile });
    if (props.beforeUpload) {
      const result = await props.beforeUpload(selectedFile);
      if (result === false) {
        return false;
      }
    }

    if (props.autoUpload) {
      return await startUpload();
    }
    return true;
  };

  // 上传开始逻辑 - 优化版
  const startUpload = async () => {
    if (!file.value || uploading.value) {
      return false;
    }

    // 重置状态
    uploadState.value = {
      paused: false,
      stopped: false,
      continueCallback: null,
    };

    uploadMetrics.value = {
      startTime: Date.now(),
      uploadSpeed: 0,
      estimatedTimeRemaining: 0,
      retryCount: 0,
    };

    uploading.value = true;
    progress.value = 0;
    isPaused.value = false;

    const targetFile = file.value;
    emit('upload-start', { file: targetFile });

    try {
      // 创建上传服务
      if (props.mockUpload) {
        currentUploadService.value = new MockUploadService();
      } else {
        currentUploadService.value = new UploadService({
          uploadUrl: props.uploadUrl,
          method: props.method,
          headers: props.headers,
          token: props.token,
          tokenType: props.tokenType,
          uploadParams: props.uploadParams,
          timeout: props.timeout,
          withCredentials: props.withCredentials,
          customUpload: props.customUpload,
        });
      }

      // 动态计算分片大小
      const optimalChunkSize = calculateOptimalChunkSize(targetFile.size);
      const chunks = fileSlice(targetFile, optimalChunkSize);
      const total = chunks.length;

      // 并发上传分片
      const uploadPromises = chunks.map((chunk, index) =>
        uploadQueue_concurrent.add(async () => {
          // 检查是否被取消或暂停
          if (uploadState.value.stopped) {
            throw new Error('Upload cancelled');
          }

          if (uploadState.value.paused) {
            await new Promise(resolve => {
              uploadState.value.continueCallback = resolve;
            });
          }

          return await retryWithBackoff(async () => {
            const result = await currentUploadService.value.uploadChunk(
              chunk,
              index,
              total,
              targetFile
            );

            // 更新进度和性能指标
            const currentProgress = Math.round(((index + 1) / total) * 100);
            progress.value = currentProgress;

            // 计算上传速度和预估时间
            const elapsed = Date.now() - uploadMetrics.value.startTime;
            const uploadedBytes = (index + 1) * chunk.size;
            uploadMetrics.value.uploadSpeed = uploadedBytes / (elapsed / 1000); // bytes/second

            const remainingBytes = targetFile.size - uploadedBytes;
            uploadMetrics.value.estimatedTimeRemaining =
              remainingBytes / uploadMetrics.value.uploadSpeed;

            emit('upload-progress', {
              file: targetFile,
              progress: currentProgress,
              chunk: index + 1,
              total,
              uploadSpeed: uploadMetrics.value.uploadSpeed,
              estimatedTimeRemaining: uploadMetrics.value.estimatedTimeRemaining,
            });

            return result;
          });
        })
      );

      // 等待所有分片上传完成
      await Promise.all(uploadPromises);
      // 标记上传完成
      // 上传成功 - 添加到文件列表
      const uploadedFile = {
        name: targetFile.name,
        size: targetFile.size,
        type: targetFile.type,
        status: 'success',
        uploadTime: new Date().toISOString(),
        url: createObjectUrl(targetFile), // 使用管理的 Object URL
        originalFile: targetFile, // 保存原始文件对象引用，用于精确的URL管理
        fileId: generateFileId(targetFile), // 保存文件ID
        uploadSpeed: uploadMetrics.value.uploadSpeed,
        retryCount: uploadMetrics.value.retryCount,
      };

      managedFileList.value.push(uploadedFile);

      // 确保进度为100%
      progress.value = 100;
      emit('upload-progress', {
        file: targetFile,
        progress: 100,
        chunk: total,
        total,
        uploadSpeed: uploadMetrics.value.uploadSpeed,
        estimatedTimeRemaining: 0,
      });

      // 延迟一下再触发成功事件，让用户看到100%
      setTimeout(() => {
        uploadCompleted = true; // 添加这行，标记上传已完成
        emit('upload-success', {
          file: targetFile,
          response: { success: true },
          metrics: uploadMetrics.value,
        });
      }, UPLOAD_CONFIG.SUCCESS_DELAY);
      return true;
    } catch (error) {
      if (error.message !== 'Upload cancelled') {
        // 上传失败 - 也添加到文件列表，但标记为失败
        const failedFile = {
          name: targetFile.name,
          size: targetFile.size,
          type: targetFile.type,
          status: 'error',
          error: error.message,
          uploadTime: new Date().toISOString(),
          url: createObjectUrl(targetFile), // 失败的文件也创建预览URL
          originalFile: targetFile, // 保存原始文件对象引用
          fileId: generateFileId(targetFile), // 保存文件ID
          retryCount: uploadMetrics.value.retryCount,
        };

        managedFileList.value.push(failedFile);

        emit('upload-error', {
          file: targetFile,
          error,
          metrics: uploadMetrics.value,
        });
      }
      return false;
    } finally {
      // 延迟隐藏上传弹窗，让用户看到完整的进度
      // 但如果已经被取消，则立即隐藏
      const delay = uploadState.value.stopped ? 0 : UPLOAD_CONFIG.COMPLETE_DELAY;
      setTimeout(() => {
        uploading.value = false;
        emit('upload-complete', {
          file: targetFile,
          success: uploadCompleted && !uploadState.value.stopped, // 修正判断逻辑
          metrics: uploadMetrics.value,
        });
      }, delay);
    }
  };

  // 暂停上传 - 实例级别
  const pauseUpload = () => {
    if (!uploading.value || isPaused.value) return false;

    uploadState.value.paused = true;
    isPaused.value = true;

    emit('upload-pause', { file: file.value });
    return true;
  };

  // 恢复上传 - 实例级别
  const resumeUpload = () => {
    if (!uploading.value || !isPaused.value) return false;

    uploadState.value.paused = false;
    isPaused.value = false;

    if (uploadState.value.continueCallback) {
      uploadState.value.continueCallback();
      uploadState.value.continueCallback = null;
    }

    emit('upload-resume', { file: file.value });
    return true;
  };

  // 取消上传
  const cancelUpload = () => {
    if (!uploading.value) return false;

    // 立即重置所有上传状态
    uploadState.value.stopped = true;
    uploadState.value.paused = false;
    isPaused.value = false;
    uploading.value = false; // 立即重置上传状态，允许重新上传
    progress.value = 0; // 重置进度

    if (uploadAbortController.value) {
      uploadAbortController.value.abort();
    }

    emit('upload-cancel', { file: file.value });
    return true;
  };

  // 清空文件列表
  const clearFiles = () => {
    // 使用精细化的 Object URL 管理清理所有 URLs
    managedFileList.value.forEach(file => {
      if (file.url) {
        revokeObjectUrl(file.url);
      }
      // 如果文件有原始文件对象，也清理其对应的URL
      if (file.originalFile) {
        revokeObjectUrlByFile(file.originalFile);
      }
    });

    managedFileList.value = [];
    file.value = null;

    // 触发清空事件
    emit('files-clear', { clearedCount: managedFileList.value.length });
  };

  // 删除单个文件
  const removeFile = index => {
    const fileToRemove = managedFileList.value[index];
    if (!fileToRemove) return;

    // 精细化释放对应的 Object URL
    if (fileToRemove.url) {
      revokeObjectUrl(fileToRemove.url);
    }

    // 如果有原始文件对象，也释放其对应的URL
    if (fileToRemove.originalFile) {
      revokeObjectUrlByFile(fileToRemove.originalFile);
    }

    managedFileList.value.splice(index, 1);
    emit('file-remove', { index, file: fileToRemove });
  };

  // 获取上传状态
  const getUploadStatus = () => {
    return {
      uploading: uploading.value,
      progress: progress.value,
      isPaused: isPaused.value,
      file: file.value,
      queueLength: uploadQueue.value.length,
      metrics: uploadMetrics.value,
    };
  };

  // 触发文件选择
  const triggerFileInput = fileInputRef => fileInputRef && fileInputRef.click();

  // 组件卸载时清理资源
  onUnmounted(() => {
    revokeAllObjectUrls();
    if (uploadAbortController.value) {
      uploadAbortController.value.abort();
    }
  });

  return {
    file,
    fileList,
    uploading,
    progress,
    isPaused,
    uploadQueue,
    uploadMetrics,
    processFile,
    startUpload,
    pauseUpload,
    resumeUpload,
    cancelUpload,
    clearFiles,
    removeFile,
    getUploadStatus,
    triggerFileInput,
    validateFile,
    // Object URL 生命周期管理方法
    revokeObjectUrlByFile,
    revokeObjectUrlById,
    getObjectUrlStats,
    cleanupExpiredUrls,
  };
}
