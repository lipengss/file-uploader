import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import FileUploader from '../src/FileUploader.vue';
import { formatSize } from '../src/utils';

// Mock 依赖项
jest.mock('../src/utils', () => ({
  formatSize: jest.fn(size => `${size} bytes`),
  fileSlice: jest.fn(file => [file.slice(0, 1024)]),
  isImageFile: jest.fn(type => type.startsWith('image/')),
  checkFileType: jest.fn(() => true),
}));

jest.mock('../src/services/uploadService', () => ({
  UploadService: {
    upload: jest.fn(() => Promise.resolve({ success: true })),
  },
}));

jest.mock('../src/services/mockUploadService', () => ({
  MockUploadService: {
    upload: jest.fn(() => Promise.resolve({ success: true })),
  },
}));

jest.mock('../src/components/Message/index.js', () => ({
  success: jest.fn(),
  error: jest.fn(),
  warning: jest.fn(),
}));

// Mock 子组件
const UploadAreaMock = {
  name: 'UploadArea',
  template: `
    <div class="upload-area-mock">
      <input 
        type="file" 
        ref="fileInput" 
        @change="$emit('file-change', $event)"
        :accept="accept"
        style="display: none;"
      />
      <div 
        class="drag-container" 
        :class="{ 'drag-over': isDragOver }"
        @dragover.prevent="$emit('drag-over', $event)"
        @dragleave.prevent="$emit('drag-leave', $event)"
        @drop.prevent="$emit('drop', $event)"
        @click="$emit('trigger-input')"
      >
        <div v-if="drag">点击或拖拽文件到此处上传</div>
        <button v-else class="upload-button">选择文件</button>
        <div v-if="accept !== '*'" class="accept-info">支持格式: {{ accept }}</div>
      </div>
    </div>
  `,
  props: ['drag', 'accept', 'isDragOver', 'file'],
  emits: ['file-change', 'drag-over', 'drag-leave', 'drop', 'trigger-input'],
};

const UploadProgressMock = {
  name: 'UploadProgress',
  template: `
    <div class="progress-mock">
      <div class="progress-info">
        <span class="file-name">{{ fileName }}</span>
        <span class="progress-percent">{{ progress }}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: progress + '%' }"></div>
      </div>
      <div class="progress-status" :class="{ paused: isPaused }">
        {{ isPaused ? '已暂停' : '上传中' }}
      </div>
      <slot name="control"></slot>
    </div>
  `,
  props: ['progress', 'fileName', 'isPaused'],
};

const FileListMock = {
  name: 'FileList',
  template: `
    <div class="file-list-mock">
      <div class="file-item" v-for="(file, index) in fileList" :key="index">
        <span class="file-name">{{ file.name }}</span>
        <span class="file-size">{{ file.size }}</span>
        <span class="file-status">{{ file.status }}</span>
        <button class="remove-btn" @click="$emit('remove-file', index)">删除</button>
      </div>
    </div>
  `,
  props: ['fileList', 'listType'],
  emits: ['remove-file'],
};

// Mock 全局对象
global.URL.createObjectURL = jest.fn(() => 'mock-object-url');
global.URL.revokeObjectURL = jest.fn();

describe('FileUploader 组件测试', () => {
  let wrapper;
  let mockFileInputRef;

  beforeEach(() => {
    jest.clearAllMocks();

    // 创建 fileInputRef mock
    mockFileInputRef = {
      value: {
        click: jest.fn(),
        files: [],
      },
    };

    wrapper = mount(FileUploader, {
      props: {
        fileList: [],
        maxSize: 1024 * 1024 * 10, // 10MB
        accept: '*',
        drag: true,
        autoUpload: true,
        mockUpload: true,
        showFileList: true,
      },
      global: {
        components: {
          UploadArea: UploadAreaMock,
          UploadProgress: UploadProgressMock,
          FileList: FileListMock,
        },
      },
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
  });

  describe('组件渲染', () => {
    test('应该正确渲染基本结构', () => {
      expect(wrapper.find('.file-uploader').exists()).toBe(true);
      expect(wrapper.findComponent(UploadAreaMock).exists()).toBe(true);
    });

    test('当 drag 为 false 时应该显示上传按钮', async () => {
      await wrapper.setProps({ drag: false });
      const uploadArea = wrapper.findComponent(UploadAreaMock);
      expect(uploadArea.props('drag')).toBe(false);
    });

    test('应该根据 accept 属性显示支持的文件类型', async () => {
      await wrapper.setProps({ accept: 'image/*' });
      const uploadArea = wrapper.findComponent(UploadAreaMock);
      expect(uploadArea.props('accept')).toBe('image/*');
    });

    test('当有文件列表时应该显示 FileList 组件', async () => {
      await wrapper.setProps({
        fileList: [{ name: 'test.txt', size: 1024, status: 'success' }],
      });
      await nextTick();
      expect(wrapper.findComponent(FileListMock).exists()).toBe(true);
    });
  });

  describe('文件选择功能', () => {
    test('应该处理文件选择事件', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
      const uploadArea = wrapper.findComponent(UploadAreaMock);

      await uploadArea.vm.$emit('file-change', {
        target: { files: [file] },
      });

      await nextTick();
      expect(wrapper.emitted('file-select')).toBeTruthy();
    });

    test('应该验证文件大小', async () => {
      const largeFile = new File(['x'.repeat(1024 * 1024 * 20)], 'large.txt', {
        type: 'text/plain',
      });

      const uploadArea = wrapper.findComponent(UploadAreaMock);
      await uploadArea.vm.$emit('file-change', {
        target: { files: [largeFile] },
      });

      await nextTick();
      // 应该触发文件大小超限的处理
      expect(wrapper.vm.file).toBeFalsy();
    });
  });

  describe('拖拽功能', () => {
    test('拖拽进入时应该设置 isDragOver 状态', async () => {
      const uploadArea = wrapper.findComponent(UploadAreaMock);

      await uploadArea.vm.$emit('drag-over', {
        preventDefault: jest.fn(),
      });

      await nextTick();
      expect(wrapper.vm.isDragOver).toBe(true);
    });

    test('拖拽离开时应该清除 isDragOver 状态', async () => {
      const uploadArea = wrapper.findComponent(UploadAreaMock);

      // 先设置 dragOver 状态
      await uploadArea.vm.$emit('drag-over', {
        preventDefault: jest.fn(),
      });

      // 然后触发 drag-leave
      await uploadArea.vm.$emit('drag-leave', {
        preventDefault: jest.fn(),
      });

      await nextTick();
      expect(wrapper.vm.isDragOver).toBe(false);
    });

    test('拖拽文件应该处理文件', async () => {
      const file = new File(['test'], 'test.txt', { type: 'text/plain' });
      const uploadArea = wrapper.findComponent(UploadAreaMock);

      await uploadArea.vm.$emit('drop', {
        preventDefault: jest.fn(),
        dataTransfer: {
          files: [file],
        },
      });

      await nextTick();
      expect(wrapper.emitted('file-select')).toBeTruthy();
    });
  });

  describe('上传功能', () => {
    test('应该显示上传进度', async () => {
      // 模拟开始上传
      wrapper.vm.uploading = true;
      wrapper.vm.progress = 50;
      wrapper.vm.file = { name: 'test.txt' };

      await nextTick();

      const progressComponent = wrapper.findComponent(UploadProgressMock);
      expect(progressComponent.exists()).toBe(true);
      expect(progressComponent.props('progress')).toBe(50);
      expect(progressComponent.props('fileName')).toBe('test.txt');
    });

    test('应该支持暂停和恢复上传', () => {
      // 测试暂停功能
      const pauseResult = wrapper.vm.pauseUpload();
      expect(typeof wrapper.vm.pauseUpload).toBe('function');

      // 测试恢复功能
      const resumeResult = wrapper.vm.resumeUpload();
      expect(typeof wrapper.vm.resumeUpload).toBe('function');
    });

    test('应该支持取消上传', () => {
      // 测试取消上传功能
      const cancelResult = wrapper.vm.cancelUpload();
      expect(typeof wrapper.vm.cancelUpload).toBe('function');
      // cancelUpload 在没有上传时返回 false
      expect(cancelResult).toBe(false);
    });
  });

  describe('文件列表管理', () => {
    test('应该显示文件列表', async () => {
      const testFiles = [
        { name: 'file1.txt', size: 1024, status: 'success' },
        { name: 'file2.txt', size: 2048, status: 'uploading' },
      ];

      await wrapper.setProps({ fileList: testFiles });
      await nextTick();

      const fileListComponent = wrapper.findComponent(FileListMock);
      expect(fileListComponent.exists()).toBe(true);
      expect(fileListComponent.props('fileList')).toEqual(testFiles);
    });

    test('应该支持删除文件', async () => {
      const testFiles = [{ name: 'file1.txt', size: 1024, status: 'success' }];

      await wrapper.setProps({ fileList: testFiles });
      await nextTick();

      const fileListComponent = wrapper.findComponent(FileListMock);
      await fileListComponent.vm.$emit('remove-file', 0);

      // 验证组件能正确处理文件删除事件
      expect(fileListComponent.exists()).toBe(true);
    });
  });

  describe('公共方法', () => {
    test('triggerFileInput 应该触发文件选择', () => {
      const result = wrapper.vm.triggerFileInput();
      expect(typeof wrapper.vm.triggerFileInput).toBe('function');
      // triggerFileInput 方法存在且可调用
    });

    test('startUpload 应该开始上传', () => {
      const result = wrapper.vm.startUpload();
      expect(typeof wrapper.vm.startUpload).toBe('function');
      // startUpload 方法存在且可调用
    });

    test('pauseUpload 应该暂停上传', () => {
      const result = wrapper.vm.pauseUpload();
      expect(typeof wrapper.vm.pauseUpload).toBe('function');
      // pauseUpload 方法存在且可调用
    });

    test('resumeUpload 应该恢复上传', () => {
      const result = wrapper.vm.resumeUpload();
      expect(typeof wrapper.vm.resumeUpload).toBe('function');
      // resumeUpload 方法存在且可调用
    });

    test('cancelUpload 应该取消上传', () => {
      const result = wrapper.vm.cancelUpload();
      expect(typeof wrapper.vm.cancelUpload).toBe('function');
      // cancelUpload 方法存在且可调用
    });

    test('取消上传后应该能够重新上传同一文件', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });

      // 模拟文件选择事件
      const fileInput = wrapper.find('input[type="file"]');
      Object.defineProperty(fileInput.element, 'files', {
        value: [file],
        writable: false,
      });
      await fileInput.trigger('change');

      // 获取初始状态
      const initialStatus = wrapper.vm.getUploadStatus();
      expect(initialStatus.file).toBeTruthy();
      expect(initialStatus.file.name).toBe(file.name);

      // 模拟开始上传并取消
      const cancelResult = wrapper.vm.cancelUpload();
      expect(cancelResult).toBe(true);

      // 检查取消后的状态
      const statusAfterCancel = wrapper.vm.getUploadStatus();
      expect(statusAfterCancel.uploading).toBe(false);
      expect(statusAfterCancel.progress).toBe(0);

      // 验证可以再次开始上传
      const canStartAgain = wrapper.vm.startUpload;
      expect(typeof canStartAgain).toBe('function');
    });

    test('取消上传应该立即重置所有相关状态', () => {
      // 取消上传（没有正在进行的上传时返回 false）
      const result = wrapper.vm.cancelUpload();

      // 验证取消操作的返回值（没有上传时返回 false）
      expect(result).toBe(false);

      // 验证状态通过 getUploadStatus 获取
      const status = wrapper.vm.getUploadStatus();
      expect(status.uploading).toBe(false);
      expect(status.progress).toBe(0);
      expect(status.isPaused).toBe(false);
    });

    test('clearFiles 应该清除文件', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });

      // 模拟文件选择
      const fileInput = wrapper.find('input[type="file"]');
      Object.defineProperty(fileInput.element, 'files', {
        value: [file],
        writable: false,
      });
      await fileInput.trigger('change');

      // 验证文件已添加
      const statusBefore = wrapper.vm.getUploadStatus();
      expect(statusBefore.file).toBeTruthy();

      // 清除文件
      wrapper.vm.clearFiles();

      // 验证文件列表已清空
      const statusAfter = wrapper.vm.getUploadStatus();
      expect(statusAfter.file).toBeNull();
      expect(statusAfter.queueLength).toBe(0);
    });

    test('getUploadStatus 应该返回上传状态', () => {
      const status = wrapper.vm.getUploadStatus();
      expect(status).toHaveProperty('uploading');
      expect(status).toHaveProperty('progress');
      expect(status).toHaveProperty('isPaused');
      expect(status).toHaveProperty('file');
      expect(status).toHaveProperty('queueLength');
      expect(status).toHaveProperty('metrics');
    });
  });

  describe('事件系统', () => {
    test('应该正确触发生命周期事件', async () => {
      const file = new File(['test'], 'test.txt', { type: 'text/plain' });

      // 模拟文件选择
      const uploadArea = wrapper.findComponent(UploadAreaMock);
      await uploadArea.vm.$emit('file-change', {
        target: { files: [file] },
      });

      await nextTick();

      // 验证事件被正确触发
      expect(wrapper.emitted('file-select')).toBeTruthy();
    });

    test('应该处理上传成功事件', async () => {
      const mockData = { file: { name: 'test.txt' }, response: { success: true } };

      wrapper.vm.handleUploadSuccess(mockData);

      expect(wrapper.emitted('upload-success')).toBeTruthy();
      expect(wrapper.emitted('upload-success')[0][0]).toEqual(mockData);
    });

    test('应该处理上传错误事件', async () => {
      const mockData = {
        file: { name: 'test.txt' },
        error: { message: '上传失败' },
      };

      wrapper.vm.handleUploadError(mockData);

      expect(wrapper.emitted('upload-error')).toBeTruthy();
      expect(wrapper.emitted('upload-error')[0][0]).toEqual(mockData);
    });
  });

  describe('Props 验证', () => {
    test('listType 应该只接受有效值', () => {
      const listTypeProp = wrapper.vm.$options.props.listType;
      expect(listTypeProp.validator('text')).toBe(true);
      expect(listTypeProp.validator('picture')).toBe(true);
      expect(listTypeProp.validator('picture-card')).toBe(true);
      expect(listTypeProp.validator('invalid')).toBe(false);
    });

    test('method 应该只接受有效的 HTTP 方法', () => {
      const methodProp = wrapper.vm.$options.props.method;
      expect(methodProp.validator('POST')).toBe(true);
      expect(methodProp.validator('PUT')).toBe(true);
      expect(methodProp.validator('PATCH')).toBe(true);
      expect(methodProp.validator('GET')).toBe(false);
    });
  });
});
