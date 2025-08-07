import FileUploader from './FileUploader.vue'
import * as utils from './utils'
import * as controller from './controller'

export default {
  install(app, options = {}) {
    app.component('FileUploader', FileUploader)

    // 添加全局方法
    app.config.globalProperties.$fileUploader = {
      ...utils,
      ...controller
    } 
  }
}
