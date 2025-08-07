import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import FileUploader from '../src/FileUploader.vue';
import { formatSize } from '../src/utils';

// Mock 依赖
jest.mock('../src/utils', () => ({
  formatSize: jest.fn((size) => `${(size / 1024 / 1024).toFixed(2)}MB`),
  fileSlice: jest.fn((file) => {
    // 模拟文件分片，返回 3 个分片
    const chunkSize = Math.ceil(file.size / 3);
    return [
      new Blob(['chunk1'], { type: file.type }),
      new Blob(['chunk2'], { type: file.type }),
      new Blob(['chunk3'], { type: file.type })
    ];
  }),
  isImageFile: jest.fn((type) => type.startsWith('image/'))
}));

jest.mock('../src/controller', () => ({
  chunkSwitch: jest.fn(),
  stop: jest.fn(),
  continueUpload: jest.fn((callback) => callback()),
  resetUploadState: jest.fn(),
  isStopped: jest.fn(() => false)
}));

jest.mock('../src/component/Message', () => ({
  success: jest.fn(),
  error: jest.fn(),
  warning: jest.fn()
}));

// Mock FileList 和 Progress 组件
jest.mock('../src/component/FileList.vue', () => ({
  name: 'FileList',
  template: '<div class="file-list-mock">FileList Mock</div>',
  props: ['fileList', 'listType']
}));

jest.mock('../src/component/Progreess.vue', () => ({
  name: 'Progress',
  template: '<div class="progress-mock"><slot name="control"></slot></div>',
  props: ['progress', 'fileName']
}));

describe('FileUploader', () => {
  let wrapper;
  
  beforeEach(() => {
    wrapper = mount(FileUploader, {
      props: {
        fileList: [],
        maxSize: 1024 * 1024 * 50, // 50MB
        accept: '*',
        drag: true,
        autoUpload: true
      }
    });
  });

  afterEach(() => {
    wrapper.unmount();
    jest.clearAllMocks();
  });

  describe('组件渲染', () => {
    test('应该正确渲染拖拽上传区域', () => {
      expect(wrapper.find('.drag-container').exists()).toBe(true);
      expect(wrapper.find('.upload-button').exists()).toBe(false);
      expect(wrapper.text()).toContain('点击或拖拽文件到此处上传');
    });

    test('当 drag 为 false 时应该显示上传按钮', async () => {
      await wrapper.setProps({ drag: false });
      expect(wrapper.find('.drag-container').exists()).toBe(false);
      expect(wrapper.find('.upload-button').exists()).toBe(true);
      expect(wrapper.find('.upload-button').text()).toBe('点击上传');
    });

    test('应该根据 accept 属性显示正确的支持文件类型', async () => {
      await wrapper.setProps({ accept: 'image/*' });
      expect(wrapper.text()).toContain('image/*');
      
      await wrapper.setProps({ accept: '*' });
      expect(wrapper.text()).toContain('支持所有文件');
    });

    test('当有文件列表时应该显示 FileList 组件', async () => {
      await wrapper.setProps({ 
        fileList: [{ name: 'test.jpg', size: 1024 }],
        showFileList: true 
      });
      expect(wrapper.find('.file-list-mock').exists()).toBe(true);
    });
  });

  describe('文件选择', () => {
    test('点击上传区域应该触发文件选择', async () => {
      const fileInput = wrapper.find('input[type="file"]');
      const clickSpy = jest.spyOn(fileInput.element, 'click');
      
      await wrapper.find('.drag-container').trigger('click');
      expect(clickSpy).toHaveBeenCalled();
    });

    test('文件选择后应该触发 file-select 事件', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
      const fileInput = wrapper.find('input[type="file"]');
      
      Object.defineProperty(fileInput.element, 'files', {
        value: [file],
        writable: false
      });
      
      await fileInput.trigger('change');
      
      expect(wrapper.emitted('file-select')).toBeTruthy();
      expect(wrapper.emitted('file-select')[0][0]).toEqual({
        file,
        size: file.size,
        type: file.type
      });
    });

    test('文件过大时应该显示错误并触发 upload-error 事件', async () => {
      const Message = require('../src/component/Message');
      const largeFile = new File(['x'.repeat(1024 * 1024 * 100)], 'large.txt', { type: 'text/plain' });
      const fileInput = wrapper.find('input[type="file"]');
      
      Object.defineProperty(fileInput.element, 'files', {
        value: [largeFile],
        writable: false
      });
      
      await fileInput.trigger('change');
      
      expect(Message.error).toHaveBeenCalled();
      expect(wrapper.emitted('upload-error')).toBeTruthy();
      expect(wrapper.emitted('upload-error')[0][0].type).toBe('size-exceeded');
    });
  });

  describe('拖拽功能', () => {
    test('拖拽进入时应该添加 drag-over 类', async () => {
      const dragContainer = wrapper.find('.drag-container');
      
      await dragContainer.trigger('dragover');
      expect(wrapper.find('.drag-over').exists()).toBe(true);
    });

    test('拖拽离开时应该移除 drag-over 类', async () => {
      const dragContainer = wrapper.find('.drag-container');
      
      await dragContainer.trigger('dragover');
      await dragContainer.trigger('dragleave');
      expect(wrapper.find('.drag-over').exists()).toBe(false);
    });

    test('拖拽文件应该触发文件处理', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
      const dragContainer = wrapper.find('.drag-container');
      
      const dropEvent = {
        dataTransfer: {
          files: [file]
        }
      };
      
      await dragContainer.trigger('drop', dropEvent);
      
      expect(wrapper.emitted('file-select')).toBeTruthy();
    });
  });

  describe('上传功能', () => {
    test('上传开始时应该显示进度条', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
      const fileInput = wrapper.find('input[type="file"]');
      
      Object.defineProperty(fileInput.element, 'files', {
        value: [file],
        writable: false
      });
      
      await fileInput.trigger('change');
      await nextTick();
      
      expect(wrapper.find('.progress-mock').exists()).toBe(true);
      expect(wrapper.emitted('upload-start')).toBeTruthy();
    });

    test('上传过程中应该触发 upload-progress 事件', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
      const fileInput = wrapper.find('input[type="file"]');
      
      Object.defineProperty(fileInput.element, 'files', {
        value: [file],
        writable: false
      });
      
      await fileInput.trigger('change');
      
      // 等待上传进度事件
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      expect(wrapper.emitted('upload-progress')).toBeTruthy();
    });

    test('before-upload 返回 false 时应该阻止上传', async () => {
      wrapper = mount(FileUploader, {
        props: {
          fileList: [],
          autoUpload: true
        }
      });
      
      // 监听 before-upload 事件并返回 false
      wrapper.vm.$emit = jest.fn((eventName, data) => {
        if (eventName === 'before-upload') {
          return false;
        }
      });
      
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
      const fileInput = wrapper.find('input[type="file"]');
      
      Object.defineProperty(fileInput.element, 'files', {
        value: [file],
        writable: false
      });
      
      await fileInput.trigger('change');
      await nextTick();
      
      // 不应该开始上传
      expect(wrapper.find('.progress-mock').exists()).toBe(false);
    });
  });

  describe('公共方法', () => {
    test('triggerFileInput 应该触发文件选择', () => {
      const fileInput = wrapper.find('input[type="file"]');
      const clickSpy = jest.spyOn(fileInput.element, 'click');
      
      wrapper.vm.triggerFileInput();
      expect(clickSpy).toHaveBeenCalled();
    });

    test('startUpload 应该开始上传', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
      wrapper.vm.file = file;
      
      const result = wrapper.vm.startUpload();
      expect(result).toBe(true);
      
      await nextTick();
      expect(wrapper.find('.progress-mock').exists()).toBe(true);
    });

    test('startUpload 没有文件时应该返回 false', () => {
      const result = wrapper.vm.startUpload();
      expect(result).toBe(false);
    });

    test('pauseUpload 应该暂停上传', async () => {
      // 设置上传状态
      wrapper.vm.uploading = true;
      wrapper.vm.isPaused = false;
      
      const result = wrapper.vm.pauseUpload();
      expect(result).toBe(true);
      expect(wrapper.vm.isPaused).toBe(true);
      expect(wrapper.emitted('upload-pause')).toBeTruthy();
    });

    test('resumeUpload 应该恢复上传', async () => {
      // 设置暂停状态
      wrapper.vm.uploading = true;
      wrapper.vm.isPaused = true;
      
      const result = wrapper.vm.resumeUpload();
      expect(result).toBe(true);
      expect(wrapper.vm.isPaused).toBe(false);
      expect(wrapper.emitted('upload-resume')).toBeTruthy();
    });

    test('cancelUpload 应该取消上传', async () => {
      // 设置上传状态
      wrapper.vm.uploading = true;
      wrapper.vm.progress = 50;
      
      const result = wrapper.vm.cancelUpload();
      expect(result).toBe(true);
      expect(wrapper.vm.uploading).toBe(false);
      expect(wrapper.vm.progress).toBe(0);
      expect(wrapper.emitted('upload-cancel')).toBeTruthy();
    });

    test('clearFiles 应该清除文件', () => {
      wrapper.vm.file = new File(['test'], 'test.txt');
      wrapper.vm.uploadQueue = [1, 2, 3];
      
      wrapper.vm.clearFiles();
      
      expect(wrapper.vm.file).toBe(null);
      expect(wrapper.vm.uploadQueue).toEqual([]);
    });

    test('getUploadStatus 应该返回当前状态', () => {
      wrapper.vm.uploading = true;
      wrapper.vm.progress = 75;
      wrapper.vm.isPaused = false;
      wrapper.vm.file = new File(['test'], 'test.txt');
      wrapper.vm.uploadQueue = [1, 2];
      
      const status = wrapper.vm.getUploadStatus();
      
      expect(status).toEqual({
        uploading: true,
        progress: 75,
        isPaused: false,
        file: wrapper.vm.file,
        queueLength: 2
      });
    });
  });

  describe('控制按钮', () => {
    beforeEach(async () => {
      // 设置上传状态以显示进度条
      wrapper.vm.uploading = true;
      wrapper.vm.file = new File(['test'], 'test.txt');
      await nextTick();
    });

    test('暂停/继续按钮应该切换上传状态', async () => {
      const pauseBtn = wrapper.find('.control-btn');
      expect(pauseBtn.text()).toBe('暂停');
      
      await pauseBtn.trigger('click');
      expect(wrapper.vm.isPaused).toBe(true);
      
      await nextTick();
      expect(pauseBtn.text()).toBe('继续');
      
      await pauseBtn.trigger('click');
      expect(wrapper.vm.isPaused).toBe(false);
    });

    test('停止按钮应该取消上传', async () => {
      const stopBtn = wrapper.find('.control-btn.stop');
      
      await stopBtn.trigger('click');
      
      expect(wrapper.vm.uploading).toBe(false);
      expect(wrapper.vm.progress).toBe(0);
    });
  });

  describe('Props 验证', () => {
    test('listType 应该只接受有效值', () => {
      const validator = wrapper.vm.$options.props.listType.validator;
      
      expect(validator('text')).toBe(true);
      expect(validator('picture')).toBe(true);
      expect(validator('picture-card')).toBe(true);
      expect(validator('invalid')).toBe(false);
    });
  });

  describe('事件系统', () => {
    test('应该正确触发所有生命周期事件', async () => {
      const file = new File(['test content'], 'test.txt', { type: 'text/plain' });
      const fileInput = wrapper.find('input[type="file"]');
      
      Object.defineProperty(fileInput.element, 'files', {
        value: [file],
        writable: false
      });
      
      await fileInput.trigger('change');
      
      // 验证事件触发顺序
      expect(wrapper.emitted('file-select')).toBeTruthy();
      expect(wrapper.emitted('before-upload')).toBeTruthy();
      expect(wrapper.emitted('upload-start')).toBeTruthy();
      
      // 等待上传完成
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      expect(wrapper.emitted('upload-progress')).toBeTruthy();
      expect(wrapper.emitted('upload-success')).toBeTruthy();
      expect(wrapper.emitted('upload-complete')).toBeTruthy();
    });
  });
});