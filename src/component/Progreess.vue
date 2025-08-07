<template>
  <teleport to="body">
    <div v-if="visible" class="progress-modal-overlay">
      <div class="progress-modal">
        <div class="modal-header">
          <div class="header-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <polyline points="14,2 14,8 20,8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <div class="header-text">
            <h3>文件上传中</h3>
            <p v-if="fileName">{{ fileName }}</p>
          </div>
        </div>
        
        <div class="modal-body">
          <div class="progress-section">
            <div class="progress-bar">
              <div 
                class="progress-fill" 
                :style="{ 
                  width: progress + '%',
                  backgroundColor: color,
                  height: strokeWidth + 'px'
                }"
              ></div>
            </div>
            
            <div class="progress-info">
              <span class="progress-text" v-if="showText">{{ progress }}%</span>
              <span class="progress-status">{{ statusText }}</span>
            </div>
          </div>
          
          <div class="control-section" v-if="$slots.control">
            <slot name="control" />
          </div>
        </div>
      </div>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps({
  visible: { // 是否显示弹窗
    type: Boolean,
    default: true,
  },
  progress: { // 进度
    type: Number,
    default: 0,
  },
  showText: { // 是否显示进度文本
    type: Boolean,
    default: true,
  },
  strokeWidth: { // 进度条宽度
    type: Number,
    default: 8,
  },
  color: { // 进度条颜色
    type: String,
    default: '#4caf50',
  },
  backgroundColor: { // 进度条背景颜色
    type: String,
    default: '#e0e0e0',
  },
  fileName: { // 文件名
    type: String,
    default: '',
  },
  isPaused: { // 是否暂停
    type: Boolean,
    default: false,
  }
});

const statusText = computed(() => {
  if (props.progress === 100) return '上传完成';
  if (props.isPaused) return '已暂停';
  return '上传中...';
});
</script>

<style scoped lang="scss">
.progress-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  backdrop-filter: blur(2px);
}

.progress-modal {
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  width: 90%;
  max-width: 420px;
  overflow: hidden;
  animation: modalSlideIn 0.3s ease-out;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: translateY(-20px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.modal-header {
  display: flex;
  align-items: center;
  padding: 24px 24px 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  
  .header-icon {
    width: 48px;
    height: 48px;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-right: 16px;
    
    svg {
      color: white;
    }
  }
  
  .header-text {
    flex: 1;
    
    h3 {
      margin: 0 0 4px 0;
      font-size: 18px;
      font-weight: 600;
    }
    
    p {
      margin: 0;
      font-size: 14px;
      opacity: 0.9;
      word-break: break-all;
    }
  }
}

.modal-body {
  padding: 24px;
}

.progress-section {
  margin-bottom: 20px;
  
  .progress-bar {
    width: 100%;
    height: v-bind('props.strokeWidth + "px"');
    background-color: v-bind('props.backgroundColor');
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 16px;
    position: relative;
    
    .progress-fill {
      height: 100%;
      border-radius: 8px;
      transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
      
      &::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(
          90deg,
          transparent,
          rgba(255, 255, 255, 0.3),
          transparent
        );
        animation: shimmer 2s infinite;
      }
    }
  }
  
  .progress-info {
    display: flex;
    justify-content: space-between;
    align-items: center;
    
    .progress-text {
      font-weight: 600;
      color: #333;
      font-size: 18px;
    }
    
    .progress-status {
      color: #666;
      font-size: 14px;
      padding: 4px 12px;
      background: #f5f5f5;
      border-radius: 20px;
    }
  }
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

.control-section {
  :deep(.controls) {
    display: flex;
    gap: 12px;
    .control-btn {
      flex: 1;
      padding: 12px 20px;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
      
      &:first-child {
        background: #2196f3;
        color: white;
        
        &:hover {
          background: #1976d2;
          transform: translateY(-1px);
        }
      }
      
      &.stop {
        background: #f44336;
        color: white;
        
        &:hover {
          background: #d32f2f;
          transform: translateY(-1px);
        }
      }
    }
  }
}

@media (max-width: 480px) {
  .progress-modal {
    width: 95%;
    margin: 0 auto;
  }
  
  .modal-header {
    padding: 20px 20px 12px;
    
    .header-icon {
      width: 40px;
      height: 40px;
      margin-right: 12px;
    }
    
    .header-text h3 {
      font-size: 16px;
    }
  }
  
  .modal-body {
    padding: 20px;
  }
  
  .control-section :deep(.controls) {
    flex-direction: column;
  }
}
</style>
