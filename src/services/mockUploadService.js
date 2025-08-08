export class MockUploadService {
  constructor() {
    this.uploadSessions = new Map();
  }

  async uploadChunk(chunk, index, total, filename) {
    // 模拟网络延迟
    await new Promise(resolve => 
      setTimeout(resolve, this.simulateNetworkDelay())
    );

    // 模拟网络错误
    if (this.simulateError()) {
      throw new Error(`模拟网络错误 - 分片 ${index + 1}/${total}`);
    }

    // 模拟上传成功
    return {
      success: true,
      chunkIndex: index,
      chunkSize: chunk.size,
      message: `分片 ${index + 1}/${total} 上传成功`,
    };
  }

  simulateNetworkDelay() {
    return Math.random() * 800 + 200;
  }

  simulateError() {
    return Math.random() < 0.05; // 5% 错误率
  }
}