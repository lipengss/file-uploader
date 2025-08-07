<template>
  <!-- 已上传文件列表 -->
  <div class="uploaded-files-list" :class="listType">
    <h3>已上传文件列表</h3>

    <!-- 文本列表 -->
    <ul v-if="listType === 'text'">
      <li
        v-for="(uploadedFile, index) in fileList"
        :key="index"
        class="file-item"
      >
        <div class="file-info">
          <span class="file-name">{{ uploadedFile.name }}</span>
          <span class="file-size">{{ formatSize(uploadedFile.size) }}</span>
        </div>
        <button @click="removeFile(index)" class="delete-btn">删除</button>
      </li>
    </ul>

    <!-- 图片列表 -->
    <ul v-else-if="listType === 'picture'" class="picture-list">
      <li
        v-for="(uploadedFile, index) in fileList"
        :key="index"
        class="picture-item"
      >
        <div class="file-thumbnail">
          <img
            v-if="isImageFile(uploadedFile.type)"
            :src="getFilePreview(uploadedFile)"
            alt="文件预览"
            class="thumbnail-img"
          />
          <div v-else class="file-icon">
            {{ getFileExtension(uploadedFile.name) }}
          </div>
        </div>
        <div class="file-info">
          <span class="file-name">{{ uploadedFile.name }}</span>
          <span class="file-size">{{ formatSize(uploadedFile.size) }}</span>
        </div>
        <button @click="removeFile(index)" class="delete-btn">删除</button>
      </li>
    </ul>

    <!-- 图片卡片列表 -->
    <div v-else-if="listType === 'picture-card'" class="picture-card-list">
      <div
        v-for="(uploadedFile, index) in fileList"
        :key="index"
        class="picture-card-item"
      >
        <div class="card-content">
          <img
            v-if="isImageFile(uploadedFile.type)"
            :src="getFilePreview(uploadedFile)"
            alt="文件预览"
            class="card-img"
          />
          <div v-else class="file-icon large">
            {{ getFileExtension(uploadedFile.name) }}
          </div>
          <div class="card-overlay">
            <button @click="removeFile(index)" class="card-delete-btn">
              删除
            </button>
          </div>
        </div>
        <div class="card-info">
          <span class="file-name">{{ uploadedFile.name }}</span>
          <span class="file-size">{{ formatSize(uploadedFile.size) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { formatSize, isImageFile } from "../utils";

const props = defineProps({
  fileList: { type: Array, default: () => [] },
  listType: {
    type: String,
    default: "text",
    validator: (value) => ["text", "picture", "picture-card"].includes(value),
  },
});

const emit = defineEmits(["removeFile"]);

// 从已上传文件列表中删除文件
const removeFile = (index) => {
  props.fileList.splice(index, 1);
  emit("removeFile", index);
};

// 获取文件扩展名
const getFileExtension = (filename) => {
  return filename.split(".").pop().toUpperCase();
};

// 获取文件预览
const getFilePreview = (file) => {
  // 如果文件对象中有 URL，则使用它
  if (file.url) {
    return file.url;
  }

  // 如果文件对象中有 preview，则使用它
  if (file.preview) {
    return file.preview;
  }

  // 如果有原始文件对象，为图片文件创建预览URL
  if (file.file && isImageFile(file.type)) {
    return URL.createObjectURL(file.file);
  }

  // 否则返回一个默认图标
  return "";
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
    padding: 15px;
    color: $text-primary;
    font-size: 16px;
    background-color: $background-light;
    border-bottom: 1px solid $border-color;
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
</style>
