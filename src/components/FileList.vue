<template>
  <!-- 已上传文件列表 -->
  <div class="uploaded-files-list" :class="listType">
    <div class="list-header">
      <h3>已上传文件列表 ({{ fileList.length }})</h3>
      <button v-if="fileList.length > 0" @click="clearAll" class="clear-all-btn">清空全部</button>
    </div>

    <!-- 文本列表 -->
    <ul v-if="listType === 'text'" class="text-list">
      <li
        v-for="(uploadedFile, index) in fileList"
        :key="getFileKey(uploadedFile, index)"
        class="file-item"
        :class="{ error: uploadedFile.status === 'error' }"
      >
        <div class="file-info">
          <span class="file-name" :title="uploadedFile.name">{{ uploadedFile.name }}</span>
          <div class="file-meta-info" v-if="uploadedFile.uploadSpeed || uploadedFile.retryCount">
            <span class="upload-speed">{{ formatSize(uploadedFile.size) }}</span>
            <span v-if="uploadedFile.uploadSpeed" class="upload-speed">
              {{ formatSpeed(uploadedFile.uploadSpeed) }}
            </span>
            <span v-if="uploadedFile.retryCount > 0" class="retry-count">
              重试 {{ uploadedFile.retryCount }} 次
            </span>
          </div>
          <div v-if="uploadedFile.status === 'error'" class="error-message">
            {{ uploadedFile.error }}
          </div>
        </div>
        <div class="file-actions">
          <button
            v-if="uploadedFile.status === 'error'"
            @click="retryUpload(index)"
            class="retry-btn"
          >
            重试
          </button>
          <button @click="removeFile(index)" class="delete-btn">删除</button>
        </div>
      </li>
    </ul>

    <!-- 图片列表 -->
    <ul v-else-if="listType === 'picture'" class="picture-list">
      <li
        v-for="(uploadedFile, index) in fileList"
        :key="getFileKey(uploadedFile, index)"
        class="picture-item"
        :class="{ error: uploadedFile.status === 'error' }"
      >
        <div class="file-thumbnail">
          <img
            v-if="isImageFile(uploadedFile.type) && uploadedFile.url"
            :src="uploadedFile.url"
            :alt="uploadedFile.name"
            class="thumbnail-img"
            @error="handleImageError"
            loading="lazy"
          />
          <div v-else class="file-icon">
            {{ getFileExtension(uploadedFile.name) }}
          </div>
        </div>
        <div class="file-info">
          <span class="file-name" :title="uploadedFile.name">{{ uploadedFile.name }}</span>
          <span class="file-size">{{ formatSize(uploadedFile.size) }}</span>
          <div v-if="uploadedFile.status === 'error'" class="error-message">
            {{ uploadedFile.error }}
          </div>
        </div>
        <div class="file-actions">
          <button
            v-if="uploadedFile.status === 'error'"
            @click="retryUpload(index)"
            class="retry-btn"
          >
            重试
          </button>
          <button @click="removeFile(index)" class="delete-btn">删除</button>
        </div>
      </li>
    </ul>

    <!-- 图片卡片列表 -->
    <div v-else-if="listType === 'picture-card'" class="picture-card-list">
      <div
        v-for="(uploadedFile, index) in fileList"
        :key="getFileKey(uploadedFile, index)"
        class="picture-card-item"
        :class="{ error: uploadedFile.status === 'error' }"
      >
        <div class="card-content">
          <img
            v-if="isImageFile(uploadedFile.type) && uploadedFile.url"
            :src="uploadedFile.url"
            :alt="uploadedFile.name"
            class="card-img"
            @error="handleImageError"
            loading="lazy"
          />
          <div v-else class="file-icon large">
            {{ getFileExtension(uploadedFile.name) }}
          </div>
          <div class="card-overlay">
            <div class="card-actions">
              <button
                v-if="uploadedFile.status === 'error'"
                @click="retryUpload(index)"
                class="card-retry-btn"
              >
                重试
              </button>
              <button @click="removeFile(index)" class="card-delete-btn">删除</button>
            </div>
          </div>
        </div>
        <div class="card-info">
          <span class="file-name" :title="uploadedFile.name">{{ uploadedFile.name }}</span>
          <span class="file-size">{{ formatSize(uploadedFile.size) }}</span>
          <div v-if="uploadedFile.status === 'error'" class="error-message">
            {{ uploadedFile.error }}
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="fileList.length === 0" class="empty-state">
      <div class="empty-icon">📁</div>
      <p>暂无上传文件</p>
    </div>
  </div>
</template>

<script setup>
  import { formatSize, isImageFile } from '../utils';
  import Message from './Message/index.js';

  const props = defineProps({
    fileList: { type: Array, default: () => [] },
    listType: {
      type: String,
      default: 'text',
      validator: value => ['text', 'picture', 'picture-card'].includes(value),
    },
  });

  const emit = defineEmits(['removeFile', 'retryUpload', 'clearAll']);

  // 生成唯一的文件key
  const getFileKey = (file, index) => {
    return `${file.name}-${file.size}-${index}`;
  };

  // 格式化上传速度
  const formatSpeed = bytesPerSecond => {
    if (bytesPerSecond < 1024) {
      return `${bytesPerSecond.toFixed(0)} B/s`;
    } else if (bytesPerSecond < 1024 * 1024) {
      return `${(bytesPerSecond / 1024).toFixed(1)} KB/s`;
    } else {
      return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
    }
  };

  // 从已上传文件列表中删除文件
  const removeFile = index => {
    const file = props.fileList[index];
    Message.success(`文件 "${file.name}" 已删除`);
    emit('removeFile', index);
  };

  // 重试上传
  const retryUpload = index => {
    emit('retryUpload', index);
  };

  // 清空所有文件
  const clearAll = () => {
    if (confirm('确定要清空所有文件吗？')) {
      Message.info('已清空所有文件');
      emit('clearAll');
    }
  };

  // 获取文件扩展名
  const getFileExtension = filename => {
    return filename.split('.').pop().toUpperCase();
  };

  // 处理图片加载错误
  const handleImageError = event => {
    console.warn('图片加载失败:', event.target.src);
    event.target.style.display = 'none';
  };
</script>

<style scoped lang="scss">
  $border-color: #e0e0e0;
  $primary-color: #2196f3;
  $danger-color: #f44336;
  $hover-danger: #d32f2f;
  $text-primary: #333;
  $text-secondary: #666;
  $background-light: #f9f9f9;

  // 公共样式 mixins
  @mixin file-info-base {
    display: flex;
    flex-direction: column;
    .file-name {
      font-weight: bold;
      color: $text-primary;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .file-size {
      font-size: 0.8em;
      color: $text-secondary;
      margin-top: 3px;
    }
  }

  @mixin delete-btn-base {
    padding: 5px 10px;
    background-color: $danger-color;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    transition: background-color 0.3s;

    &:hover {
      background-color: $hover-danger;
    }
  }

  @mixin file-icon-base {
    font-weight: bold;
    color: $text-secondary;
  }

  @mixin list-item-base {
    padding: 10px 15px;
    border-bottom: 1px solid $border-color;

    &:last-child {
      border-bottom: none;
    }
  }

  @mixin image-base {
    max-width: 100%;
    max-height: 100%;
  }

  /* 已上传文件列表样式 */
  .uploaded-files-list {
    border: 1px solid $border-color;
    border-radius: 4px;
    margin-top: 20px;
    h3 {
      margin: 0;
      color: $text-primary;
      font-size: 16px;
      background-color: $background-light;
    }

    ul {
      list-style: none;
      padding: 0;
      margin: 0;
    }
  }

  /* 文本列表样式 */
  .file-item {
    @include list-item-base;
    display: flex;
    justify-content: space-between;
    align-items: center;
    .file-info {
      @include file-info-base;
      flex: 1;
      min-width: 0;
      @include file-info-base;
    }

    .delete-btn {
      @include delete-btn-base;
    }
  }

  /* 图片列表样式 */
  .picture-list {
    .picture-item {
      @include list-item-base;
      display: flex;
      align-items: center;

      .file-thumbnail {
        width: 60px;
        height: 60px;
        margin-right: 15px;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: $background-light;
        border: 1px solid $border-color;
        border-radius: 4px;
        overflow: hidden;

        .thumbnail-img {
          @include image-base;
          object-fit: cover;
        }

        .file-icon {
          @include file-icon-base;
          font-size: 14px;
        }
      }

      .file-info {
        @include file-info-base;
        flex: 1;
        min-width: 0;
        .file-name {
          max-width: 100%;
        }
        .file-size {
          white-space: nowrap;
        }
      }

      .delete-btn {
        @include delete-btn-base;
      }
    }
  }

  /* 图片卡片列表样式 */
  .picture-card-list {
    display: flex;
    flex-wrap: wrap;
    padding: 15px;
    gap: 15px;

    .picture-card-item {
      width: calc(33.333% - 10px);
      border: 1px solid $border-color;
      border-radius: 4px;
      overflow: hidden;
      position: relative;

      .card-content {
        height: 120px;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: $background-light;

        .card-img {
          @include image-base;
          object-fit: contain;
        }

        .file-icon.large {
          @include file-icon-base;
          font-size: 24px;
        }

        .card-overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-color: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0;
          transition: opacity 0.3s;
        }

        &:hover .card-overlay {
          opacity: 1;
        }

        .card-delete-btn {
          @include delete-btn-base;
        }
      }

      .card-info {
        padding: 8px;
        border-top: 1px solid $border-color;

        .file-name {
          display: block;
          font-size: 12px;
          font-weight: bold;
          color: $text-primary;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .file-size {
          display: block;
          font-size: 11px;
          color: $text-secondary;
          margin-top: 2px;
        }
      }
    }
  }

  /* 响应式调整 */
  @media (max-width: 768px) {
    .picture-card-list {
      .picture-card-item {
        width: calc(50% - 7.5px);
      }
    }
  }

  @media (max-width: 480px) {
    .picture-card-list {
      .picture-card-item {
        width: 100%;
      }
    }
  }

  // 添加新的样式
  .list-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 15px;
    background-color: #f9f9f9;
    h3 {
      margin: 0;
      color: #333;
      font-size: 16px;
    }

    .clear-all-btn {
      padding: 6px 12px;
      background-color: #ff9800;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;

      &:hover {
        background-color: #f57c00;
      }
    }
  }

  .file-item,
  .picture-item {
    &.error {
      background-color: #ffebee;
      border-left: 4px solid #f44336;
    }
  }

  .file-meta-info {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 4px;
    .upload-speed,
    .retry-count {
      font-size: 11px;
      color: #666;
      background-color: #f0f0f0;
      padding: 2px 6px;
      border-radius: 10px;
    }
  }

  .error-message {
    color: #f44336;
    font-size: 12px;
    margin-top: 4px;
  }

  .file-actions {
    display: flex;
    gap: 8px;
  }

  .retry-btn {
    padding: 4px 8px;
    background-color: #2196f3;
    color: white;
    border: none;
    border-radius: 3px;
    cursor: pointer;
    font-size: 12px;

    &:hover {
      background-color: #1976d2;
    }
  }

  .empty-state {
    text-align: center;
    padding: 40px 20px;
    color: #999;

    .empty-icon {
      font-size: 48px;
      margin-bottom: 16px;
    }
  }

  // 响应式设计
  @media (max-width: 768px) {
    .file-item,
    .picture-item {
      flex-direction: column;
      align-items: flex-start;
    }

    .file-actions {
      margin-top: 8px;
      width: 100%;
      justify-content: flex-end;
    }
  }
</style>
