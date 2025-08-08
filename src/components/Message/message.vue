<!-- src/components/Message/Message.vue -->
<template>
  <transition name="message-fade">
    <div
      v-if="visible"
      class="message"
      :class="[`message--${type}`]"
      @click="close"
    >
      <div class="message__content">{{ message }}</div>
    </div>
  </transition>
</template>

<script setup>
import { ref, onMounted } from "vue";

const props = defineProps({
  message: String,
  type: {
    type: String,
    default: "info", // 'success' | 'warning' | 'error' | 'info'
  },
  duration: {
    type: Number,
    default: 3000, // 默认 3 秒后消失
  },
  onClose: Function, // 关闭回调
});

const visible = ref(false);

const close = () => {
  visible.value = false;
  setTimeout(() => {
    props.onClose?.(); // 通知父级销毁
  }, 300); // 等待动画结束
};

onMounted(() => {
  visible.value = true;
  setTimeout(close, props.duration);
});
</script>

<style scoped>
.message {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 6px 20px;
  border-radius: 4px;
  background-color: #fff;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  z-index: 9999;
  display: flex;
  align-items: center;
  border-width: 1px;
  border-style: solid;
}

.message--success {
  color: #67c23a;
  background-color: #f0f9eb;
  border-color: #67c23a;
}

.message--error {
  color: #f56c6c;
  background-color: #fef0f0;
  border-color: #f56c6c;
}

.message--warning {
  color: #e6a23c;
  background-color: #fdf6ec;
  border-color: #e6a23c;
}

.message--info {
  color: #909399;
  background-color: #f4f4f5;
  border-color: #909399;
}

.message-fade-enter-active,
.message-fade-leave-active {
  transition: opacity 0.3s, transform 0.3s;
}

.message-fade-enter-from,
.message-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -20px);
}
</style>
