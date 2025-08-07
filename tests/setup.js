// 全局测试设置
global.URL.createObjectURL = jest.fn(() => 'mocked-url');
global.URL.revokeObjectURL = jest.fn();

// Mock console 方法以避免测试输出干扰
global.console = {
  ...console,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

// Mock File 和 Blob 构造函数
global.File = class MockFile {
  constructor(parts, filename, properties = {}) {
    this.parts = parts;
    this.name = filename;
    this.size = parts.reduce((acc, part) => acc + part.length, 0);
    this.type = properties.type || '';
    this.lastModified = properties.lastModified || Date.now();
  }
};

global.Blob = class MockBlob {
  constructor(parts = [], properties = {}) {
    this.parts = parts;
    this.size = parts.reduce((acc, part) => acc + part.length, 0);
    this.type = properties.type || '';
  }
};