// src/components/Message/index.js
import { createApp } from 'vue';
import MessageComponent from './message.vue';

const messageTypes = ['success', 'error', 'warning', 'info'];

const Message = (options) => {
  if (typeof options === 'string') {
    options = { message: options };
  }

  // 创建挂载节点
  const mountNode = document.createElement('div');
  document.body.appendChild(mountNode);

  // 创建 Vue 应用实例
  const app = createApp(MessageComponent, {
    ...options,
    onClose: () => {
      app.unmount(); // 卸载组件
      document.body.removeChild(mountNode); // 移除 DOM 节点
    },
  });

  // 挂载并显示
  app.mount(mountNode);
};

// 添加快捷方法（Message.success()）
messageTypes.forEach((type) => {
  Message[type] = (message) => {
    return Message({ type, message });
  };
});

// 全局挂载（支持 app.use(Message)）
const install = (app) => {
  app.config.globalProperties.$message = Message;
};

export default {
  install,
  ...Message, // 同时支持直接调用 Message()
};