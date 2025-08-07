import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: 'src/index.js',
      name: 'MyFileUploader',
      fileName: 'my-file-uploader',
    },
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: {
          vue: 'Vue'
        }
      },
      input: {
        basic: resolve(__dirname, 'demo/basic/index.html'),
        styled: resolve(__dirname, 'demo/styled/index.html'),
        advanced: resolve(__dirname, 'demo/advanced/index.html')
      }
    }
  },
  // 多页面支持
  root: '.',
  server: {
    open: '/demo/basic/index.html'
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src')
    }
  }
})