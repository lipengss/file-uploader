export class UploadService {
  constructor(config) {
    this.config = {
      timeout: 30000,
      maxRetries: 3,
      retryDelay: 1000,
      ...config
    };
  }

  async uploadChunk(chunk, index, total, file) {
    if (this.config.mockUpload) {
      return this.mockUpload(chunk, index, total);
    }

    if (this.config.customUpload) {
      return this.config.customUpload({ 
        chunk, 
        index, 
        total, 
        filename: file.name,
        file 
      });
    }

    return this.realUpload(chunk, index, total, file);
  }

  async mockUpload(chunk, index, total) {
    // 模拟网络延迟
    const delay = Math.random() * 500 + 100;
    await new Promise(resolve => setTimeout(resolve, delay));

    // 模拟网络错误（降低错误率）
    if (Math.random() < 0.02) { // 2% 错误率
      throw new Error(`模拟网络错误 - 分片 ${index + 1}/${total}`);
    }

    return {
      success: true,
      chunkIndex: index,
      chunkSize: chunk.size,
      message: `分片 ${index + 1}/${total} 上传成功`,
    };
  }

  async realUpload(chunk, index, total, file) {
    const formData = new FormData();
    formData.append('chunk', chunk);
    formData.append('chunkIndex', index);
    formData.append('totalChunks', total);
    formData.append('filename', file.name);
    formData.append('fileSize', file.size);
    formData.append('fileMd5', await this.calculateMD5(chunk)); // 添加校验

    // 添加自定义参数
    Object.keys(this.config.uploadParams || {}).forEach(key => {
      formData.append(key, this.config.uploadParams[key]);
    });

    const headers = { ...this.config.headers };

    // 添加认证头
    if (this.config.token) {
      headers['Authorization'] = `${this.config.tokenType} ${this.config.token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, this.config.timeout);

    try {
      const response = await fetch(this.config.uploadUrl, {
        method: this.config.method,
        body: formData,
        headers,
        credentials: this.config.withCredentials ? 'include' : 'same-origin',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
      }

      const result = await response.json();
      
      // 验证响应格式
      if (!result || typeof result !== 'object') {
        throw new Error('Invalid response format');
      }

      return result;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new Error('上传超时，请检查网络连接');
      }
      
      if (error.message.includes('Failed to fetch')) {
        throw new Error('网络连接失败，请检查网络设置');
      }
      
      throw error;
    }
  }

  // 添加文件校验
  async calculateMD5(chunk) {
    // 简化版MD5计算，实际项目中建议使用crypto-js
    const buffer = await chunk.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
}
