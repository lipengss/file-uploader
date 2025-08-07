let paused = false
let stopped = false
let continueCallback = null

/**
 * 切换暂停/继续状态
 * @returns {boolean} 当前的暂停状态
 */
export function chunkSwitch() {
  if (paused) {
    paused = false
    if (continueCallback) {
      continueCallback()
      continueCallback = null
    }
  } else {
    paused = true
  }
  return paused
}

/**
 * 停止上传
 */
export function stop() {
  paused = true
  stopped = true
  continueCallback = null
}

/**
 * 重置上传状态
 */
export function resetUploadState() {
  paused = false
  stopped = false
  continueCallback = null
}

/**
 * 检查是否已停止
 * @returns {boolean} 是否已停止
 */
export function isStopped() {
  return stopped
}

/**
 * 继续上传
 * @param {Function} callback 继续上传时的回调函数
 */
export function continueUpload(callback) {
  continueCallback = callback
  if (!paused) {
    callback()
  }
}
