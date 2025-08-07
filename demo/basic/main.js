import { createApp } from 'vue'
import App from './app.vue'
import MyFileUploader from '../../src'


const app = createApp(App)
app.use(MyFileUploader)
app.mount('#app')