# My File Uploader

一个功能强大、易于使用的 Vue 3 文件上传组件，支持拖拽上传、分片上传、暂停恢复、进度显示等特性。

## ✨ 特性

- 🚀 **Vue 3 组合式 API** - 基于最新的 Vue 3 技术栈
- 📁 **拖拽上传** - 支持文件拖拽到上传区域
- ⚡ **分片上传** - 大文件自动分片，提高上传效率
- ⏸️ **暂停/恢复** - 支持上传过程中暂停和恢复
- 📊 **实时进度** - 显示上传进度、速度和预估时间
- 🔄 **自动重试** - 网络异常时自动重试，支持指数退避
- 🎨 **多种显示模式** - 支持文本、图片、卡片等显示模式
- 🛡️ **类型安全** - 完整的 TypeScript 支持
- 🧪 **单元测试** - 完善的测试覆盖
- 🎯 **Mock 模式** - 支持模拟上传，便于开发调试

## 📦 安装

```bash
npm install my-file-uploader
```

## 🚀 快速开始

### 基础用法

```vue
<template>
  <FileUploader
    v-model:file-list="fileList"
    :mock-upload="true"
    @upload-success="handleSuccess"
  />
</template>

<script setup>
import { ref } from 'vue'
import FileUploader from 'my-file-uploader'

const fileList = ref([])

const handleSuccess = (data) => {
  console.log('上传成功:', data)
}
</script>
```

### 真实上传

```vue
<template>
  <FileUploader
    v-model:file-list="fileList"
    upload-url="/api/upload"
    :headers="{ Authorization: 'Bearer token' }"
    :max-size="104857600"
    accept="image/*,video/*"
    @upload-success="handleSuccess"
    @upload-error="handleError"
  />
</template>

<script setup>
import { ref } from 'vue'
import FileUploader from 'my-file-uploader'

const fileList = ref([])

const handleSuccess = (data) => {
  console.log('上传成功:', data)
}

const handleError = (error) => {
  console.error('上传失败:', error)
}
</script>
```

## 📋 API 文档

### Props

#### 基础配置

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `fileList` | `Array` | `[]` | 文件列表 |
| `showFileList` | `Boolean` | `true` | 是否显示文件列表 |
| `maxSize` | `Number` | `52428800` | 最大文件大小（字节），默认50MB |
| `accept` | `String` | `'*'` | 接受的文件类型 |
| `chunkSize` | `Number` | `1048576` | 分片大小（字节），默认1MB |

#### UI 配置

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `drag` | `Boolean` | `true` | 是否启用拖拽上传 |
| `listType` | `String` | `'text'` | 文件列表显示类型：`text` \| `picture` \| `picture-card` |
| `progressOption` | `Object` | `{}` | 进度条配置选项 |

#### 上传行为配置

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `autoUpload` | `Boolean` | `true` | 是否自动上传 |
| `beforeUpload` | `Function` | `null` | 上传前的钩子函数 |
| `mockUpload` | `Boolean` | `false` | 是否启用模拟上传 |

#### 真实上传配置

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `uploadUrl` | `String` | `'/upload'` | 上传接口地址 |
| `method` | `String` | `'POST'` | 请求方法：`POST` \| `PUT` \| `PATCH` |
| `headers` | `Object` | `{}` | 请求头 |
| `token` | `String` | `''` | 认证令牌 |
| `tokenType` | `String` | `'Bearer'` | 令牌类型 |
| `uploadParams` | `Object` | `{}` | 额外的上传参数 |
| `timeout` | `Number` | `30000` | 请求超时时间（毫秒） |
| `withCredentials` | `Boolean` | `false` | 是否携带凭证 |
| `customUpload` | `Function` | `null` | 自定义上传函数 |

### Events

| 事件名 | 参数 | 说明 |
|--------|------|------|
| `file-select` | `{ file }` | 文件选择时触发 |
| `file-remove` | `{ file }` | 文件移除时触发 |
| `before-upload` | `{ file }` | 上传前触发 |
| `upload-start` | `{ file }` | 开始上传时触发 |
| `upload-progress` | `{ file, progress, chunk, total, uploadSpeed, estimatedTimeRemaining }` | 上传进度更新时触发 |
| `upload-success` | `{ file, response, metrics }` | 上传成功时触发 |
| `upload-error` | `{ file, error, metrics }` | 上传失败时触发 |
| `upload-complete` | `{ file, success, metrics }` | 上传完成时触发（无论成功失败） |
| `upload-pause` | `{ file }` | 上传暂停时触发 |
| `upload-resume` | `{ file }` | 上传恢复时触发 |
| `upload-cancel` | `{ file }` | 上传取消时触发 |

### Methods

通过模板引用可以调用以下方法：

```vue
<template>
  <FileUploader ref="uploaderRef" />
  <button @click="startUpload">开始上传</button>
</template>

<script setup>
import { ref } from 'vue'

const uploaderRef = ref()

const startUpload = () => {
  uploaderRef.value.startUpload()
}
</script>
```

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| `startUpload()` | - | `Boolean` | 开始上传 |
| `pauseUpload()` | - | `Boolean` | 暂停上传 |
| `resumeUpload()` | - | `Boolean` | 恢复上传 |
| `cancelUpload()` | - | `Boolean` | 取消上传 |
| `clearFiles()` | - | - | 清空文件列表 |
| `removeFile(file)` | `file` | - | 移除指定文件 |
| `getUploadStatus()` | - | `Object` | 获取上传状态 |

## 🎨 样式定制

组件提供了丰富的 CSS 变量用于样式定制：

```css
.file-uploader {
  --upload-area-border: #d9d9d9;
  --upload-area-border-dashed: 2px dashed var(--upload-area-border);
  --upload-area-bg: #fafafa;
  --upload-area-hover-border: #1890ff;
  --progress-bg: #f0f0f0;
  --progress-color: #1890ff;
  --success-color: #52c41a;
  --error-color: #ff4d4f;
}
```

## 🧪 开发

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build

# 运行测试
npm test

# 代码格式化
npm run format

# 代码检查
npm run lint
```

## 📁 项目结构