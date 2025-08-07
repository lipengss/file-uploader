# FileUploader 组件文档

## 概述

FileUploader 是一个功能强大的 Vue 3 文件上传组件，支持拖拽上传、分片上传、进度显示、暂停/恢复等功能。

## 安装和使用

```javascript
import FileUploader from './src/FileUploader.vue';
```

```vue
<template>
  <FileUploader
    ref="uploaderRef"
    :fileList="fileList"
    :maxSize="1024 * 1024 * 100"
    :accept="'image/*'"
    :listType="'picture-card'"
    :drag="true"
    :autoUpload="false"
    @before-upload="handleBeforeUpload"
    @upload-success="handleUploadSuccess"
    @upload-error="handleUploadError"
  />
</template>
```

## Props 属性

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `fileList` | Array | `[]` | 已上传文件列表 |
| `showFileList` | Boolean | `true` | 是否显示文件列表 |
| `maxSize` | Number | `52428800` (50MB) | 文件最大大小限制（字节） |
| `accept` | String | `'*'` | 接受的文件类型，如 `'image/*'` 或 `'.jpg,.png'` |
| `progressOption` | Object | 见下方 | 进度条配置选项 |
| `listType` | String | `'text'` | 文件列表显示类型：`'text'` \| `'picture'` \| `'picture-card'` |
| `drag` | Boolean | `true` | 是否支持拖拽上传 |
| `autoUpload` | Boolean | `true` | 是否自动上传（选择文件后立即上传） |

### progressOption 默认配置

```javascript
{
  showText: true,        // 是否显示进度文本
  strokeWidth: 10,       // 进度条宽度
  color: '#4caf50',      // 进度条颜色
  backgroundColor: '#e0e0e0'  // 进度条背景色
}
```

## Events 事件

| 事件名 | 参数 | 说明 |
|--------|------|------|
| `before-upload` | `{ file, size, type }` | 上传前触发，返回 `false` 可阻止上传 |
| `upload-start` | `{ file, size, type }` | 开始上传时触发 |
| `upload-progress` | `{ file, progress, loaded, total, chunk }` | 上传进度更新时触发 |
| `upload-success` | `{ file, response, progress }` | 上传成功时触发 |
| `upload-error` | `{ file, error, type, progress }` | 上传失败时触发 |
| `upload-complete` | `{ file, success, progress, error? }` | 上传完成时触发（无论成功失败） |
| `file-select` | `{ file, size, type }` | 文件选择时触发 |
| `file-remove` | `{ file }` | 文件移除时触发 |
| `upload-pause` | `{ file, progress }` | 上传暂停时触发 |
| `upload-resume` | `{ file, progress }` | 上传恢复时触发 |
| `upload-cancel` | `{ file }` | 上传取消时触发 |

## Methods 公共方法

通过 `ref` 调用组件的公共方法：

```javascript
const uploaderRef = ref(null);

// 调用方法
uploaderRef.value.startUpload();
```

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| `triggerFileInput()` | - | - | 手动触发文件选择对话框 |
| `startUpload(file?)` | `file?: File` | `Boolean` | 手动开始上传，可指定文件或使用当前选择的文件 |
| `pauseUpload()` | - | `Boolean` | 暂停当前上传，返回是否成功暂停 |
| `resumeUpload()` | - | `Boolean` | 恢复暂停的上传，返回是否成功恢复 |
| `cancelUpload()` | - | `Boolean` | 取消当前上传，返回是否成功取消 |
| `clearFiles()` | - | - | 清除所有文件选择 |
| `getUploadStatus()` | - | `Object` | 获取当前上传状态 |

### getUploadStatus() 返回值

```javascript
{
  uploading: false,     // 是否正在上传
  progress: 0,          // 上传进度 (0-100)
  isPaused: false,      // 是否已暂停
  file: null,           // 当前文件对象
  queueLength: 0        // 上传队列长度
}
```

## 使用示例

### 基础用法

```vue
<template>
  <FileUploader
    :fileList="fileList"
    :maxSize="1024 * 1024 * 10"
    accept="image/*"
    @upload-success="handleSuccess"
  />
</template>

<script setup>
import { ref } from 'vue';
import FileUploader from './FileUploader.vue';

const fileList = ref([]);

const handleSuccess = (data) => {
  console.log('上传成功:', data);
};
</script>
```

### 手动上传模式

```vue
<template>
  <FileUploader
    ref="uploaderRef"
    :fileList="fileList"
    :autoUpload="false"
    @file-select="handleFileSelect"
  />
  
  <div class="controls">
    <button @click="startUpload">开始上传</button>
    <button @click="pauseUpload">暂停</button>
    <button @click="resumeUpload">恢复</button>
    <button @click="cancelUpload">取消</button>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import FileUploader from './FileUploader.vue';

const uploaderRef = ref(null);
const fileList = ref([]);

const handleFileSelect = (data) => {
  console.log('文件已选择:', data.file.name);
};

const startUpload = () => {
  uploaderRef.value.startUpload();
};

const pauseUpload = () => {
  uploaderRef.value.pauseUpload();
};

const resumeUpload = () => {
  uploaderRef.value.resumeUpload();
};

const cancelUpload = () => {
  uploaderRef.value.cancelUpload();
};
</script>
```

### 图片上传预览

```vue
<template>
  <FileUploader
    :fileList="fileList"
    listType="picture-card"
    accept="image/*"
    :maxSize="1024 * 1024 * 5"
    @before-upload="validateImage"
    @upload-success="handleImageSuccess"
  />
</template>

<script setup>
import { ref } from 'vue';
import FileUploader from './FileUploader.vue';

const fileList = ref([]);

const validateImage = (data) => {
  const { file } = data;
  const isValidType = ['image/jpeg', 'image/png', 'image/gif'].includes(file.type);
  
  if (!isValidType) {
    alert('只支持 JPG、PNG、GIF 格式的图片');
    return false; // 阻止上传
  }
  
  return true;
};

const handleImageSuccess = (data) => {
  console.log('图片上传成功:', data);
};
</script>
```

### 监听所有事件

```vue
<template>
  <FileUploader
    ref="uploaderRef"
    :fileList="fileList"
    @before-upload="onBeforeUpload"
    @upload-start="onUploadStart"
    @upload-progress="onUploadProgress"
    @upload-success="onUploadSuccess"
    @upload-error="onUploadError"
    @upload-complete="onUploadComplete"
    @file-select="onFileSelect"
    @upload-pause="onUploadPause"
    @upload-resume="onUploadResume"
    @upload-cancel="onUploadCancel"
  />
</template>

<script setup>
import { ref } from 'vue';
import FileUploader from './FileUploader.vue';

const uploaderRef = ref(null);
const fileList = ref([]);

const onBeforeUpload = (data) => {
  console.log('上传前:', data);
  // 可以在这里进行文件验证
  // 返回 false 可以阻止上传
};

const onUploadStart = (data) => {
  console.log('开始上传:', data);
};

const onUploadProgress = (data) => {
  console.log(`上传进度: ${data.progress}%`);
};

const onUploadSuccess = (data) => {
  console.log('上传成功:', data);
};

const onUploadError = (data) => {
  console.log('上传失败:', data);
};

const onUploadComplete = (data) => {
  console.log('上传完成:', data);
};

const onFileSelect = (data) => {
  console.log('文件选择:', data);
};

const onUploadPause = (data) => {
  console.log('上传暂停:', data);
};

const onUploadResume = (data) => {
  console.log('上传恢复:', data);
};

const onUploadCancel = (data) => {
  console.log('上传取消:', data);
};
</script>
```

## 特性

- ✅ 支持拖拽上传
- ✅ 支持分片上传
- ✅ 支持上传进度显示
- ✅ 支持暂停/恢复上传
- ✅ 支持取消上传
- ✅ 支持文件大小限制
- ✅ 支持文件类型限制
- ✅ 支持多种文件列表显示模式
- ✅ 支持图片预览
- ✅ 完整的事件系统
- ✅ 丰富的公共方法
- ✅ TypeScript 友好

## 注意事项

1. 组件使用 Vue 3 Composition API 开发
2. 需要配合后端接口实现真实的文件上传功能
3. 分片上传需要后端支持文件合并
4. 图片预览功能会创建 Object URL，注意内存管理
5. 文件大小限制在客户端进行，服务端也应该进行相应验证

## 开发和构建

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建
npm run build
```

## 许可证

MIT License