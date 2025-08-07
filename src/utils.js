/**
 * 格式化文件大小
 * @param {number} size 文件大小（字节）
 * @returns {string} 格式化后的大小
 */
export function formatSize(size) {
  if (size === 0) return '0B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  const i = Math.floor(Math.log(size) / Math.log(k))
  return (size / Math.pow(k, i)).toFixed(2) + sizes[i]
}

/**
 * 格式化百分比
 * @param {number} current 当前值
 * @param {number} total 总值
 * @returns {string} 格式化后的百分比
 */
export function formatPercentage(current, total) {
  if (!total) return '0%'
  return ((current / total) * 100).toFixed(2) + '%'
}

/**
 * 将文件分割成多个块
 * @param {File} file 要分割的文件
 * @param {number} chunkSize 每个块的大小（字节）
 * @returns {Array} 文件块数组
 */
export function fileSlice(file, chunkSize = 2 * 1024 * 1024) {
  if (!file) return []
  
  const chunks = []
  const total = Math.ceil(file.size / chunkSize)
  for (let i = 0; i < total; i++) {
    const start = i * chunkSize
    const end = Math.min(start + chunkSize, file.size)
    chunks.push(file.slice(start, end))
  }
  return chunks
}

/**
 * 打开文件选择对话框
 * @param {Function} callback 选择文件后的回调函数
 */
export function fileShow(callback) {
  const input = document.createElement('input')
  input.type = 'file'
  input.style.display = 'none'
  input.onchange = (e) => {
    const file = e.target.files[0]
    if (file && callback) callback(file)
  }
  document.body.appendChild(input)
  input.click()
  setTimeout(() => document.body.removeChild(input), 500)
}

/**
 * 检查文件类型是否在允许的类型列表中
 * @param {File} file 要检查的文件
 * @param {Array} allowedTypes 允许的文件类型数组
 * @returns {boolean} 是否允许
 */
export function checkFileType(file, allowedTypes = []) {
  if (allowedTypes.length === 0) return true
  
  const fileType = file.type
  const fileExtension = file.name.split('.').pop().toLowerCase()
  
  return allowedTypes.some(type => {
    // 检查MIME类型
    if (fileType && fileType.includes(type)) return true
    // 检查文件扩展名
    if (fileExtension === type.replace('.', '')) return true
    return false
  })
}

/**
 * 检查文件类型是否为图片
 * @param {string} fileType 文件类型
 * @returns {boolean} 是否为图片
 */
export function isImageFile(fileType) {
  return fileType && fileType.startsWith('image/');
}

