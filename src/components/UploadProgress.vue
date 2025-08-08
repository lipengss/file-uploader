<template>
  <teleport to="body">
    <div class="progress-modal-overlay" @click.self="handleOverlayClick">
      <div class="progress-modal" :class="{ error: isError, success: isSuccess }">
        <div class="modal-header">
          <div class="header-icon">
            <svg
              v-if="!isError && !isSuccess"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <polyline
                points="14,2 14,8 20,8"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <svg v-else-if="isError" width="24" height="24" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" />
              <line x1="15" y1="9" x2="9" y2="15" stroke="currentColor" stroke-width="2" />
              <line x1="9" y1="9" x2="15" y2="15" stroke="currentColor" stroke-width="2" />
            </svg>
            <svg v-else width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M22 11.08V12a10 10 0 1 1-5.93-9.14"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <polyline
                points="22,4 12,14.01 9,11.01"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <div class="header-text">
            <h3>{{ headerTitle }}</h3>
            <p v-if="fileName" :title="fileName">{{ fileName }}</p>
          </div>
          <button class="close-btn" @click="$emit('close')" v-if="canClose">×</button>
        </div>

        <div class="modal-body">
          <div class="progress-section">
            <div class="progress-bar">
              <div
                class="progress-fill"
                :style="{
                  width: progress + '%',
                  backgroundColor: progressColor,
                  height: strokeWidth + 'px',
                }"
              ></div>
            </div>

            <div class="progress-info">
              <span class="progress-text" v-if="showText">{{ progress }}%</span>
              <span class="progress-status">{{ statusText }}</span>
            </div>

            <!-- 性能指标显示 -->
            <div class="metrics-info" v-if="metrics && !isError">
              <div class="metric-item" v-if="metrics.uploadSpeed">
                <span class="metric-label">上传速度:</span>
                <span class="metric-value">{{ formatSpeed(metrics.uploadSpeed) }}</span>
              </div>
              <div class="metric-item" v-if="metrics.estimatedTimeRemaining > 0">
                <span class="metric-label">预计剩余:</span>
                <span class="metric-value">{{ formatTime(metrics.estimatedTimeRemaining) }}</span>
              </div>
              <div class="metric-item" v-if="metrics.retryCount > 0">
                <span class="metric-label">重试次数:</span>
                <span class="metric-value">{{ metrics.retryCount }}</span>
              </div>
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

<script setup>
  import { computed } from 'vue';

  const props = defineProps({
    progress: {
      type: Number,
      default: 0,
    },
    showText: {
      type: Boolean,
      default: true,
    },
    strokeWidth: {
      type: Number,
      default: 8,
    },
    color: {
      type: String,
      default: '#4caf50',
    },
    backgroundColor: {
      type: String,
      default: '#e0e0e0',
    },
    fileName: {
      type: String,
      default: '',
    },
    isPaused: {
      type: Boolean,
      default: false,
    },
    isError: {
      type: Boolean,
      default: false,
    },
    isSuccess: {
      type: Boolean,
      default: false,
    },
    canClose: {
      type: Boolean,
      default: false,
    },
    metrics: {
      type: Object,
      default: null,
    },
  });

  const emit = defineEmits(['close']);

  const headerTitle = computed(() => {
    if (props.isError) return '上传失败';
    if (props.isSuccess) return '上传成功';
    if (props.progress === 100) return '上传完成';
    return '文件上传中';
  });

  const statusText = computed(() => {
    if (props.isError) return '上传出错，请重试';
    if (props.progress === 100) return '上传完成';
    if (props.isPaused) return '已暂停';
    return '上传中...';
  });

  const progressColor = computed(() => {
    if (props.isError) return '#f44336';
    if (props.isSuccess || props.progress === 100) return '#4caf50';
    if (props.isPaused) return '#ff9800';
    return props.color;
  });

  // 格式化上传速度
  const formatSpeed = bytesPerSecond => {
    if (bytesPerSecond < 1024) {
      return `${bytesPerSecond.toFixed(0)} B/s`;
    } else if (bytesPerSecond < 1024 * 1024) {
      return `${(bytesPerSecond / 1024).toFixed(1)} KB/s`;
    } else {
      return `${(bytesPerSecond / (1024 * 1024)).toFixed(1)} MB/s`;
    }
  };

  // 格式化时间
  const formatTime = seconds => {
    if (seconds < 60) {
      return `${Math.ceil(seconds)}秒`;
    } else if (seconds < 3600) {
      return `${Math.ceil(seconds / 60)}分钟`;
    } else {
      return `${Math.ceil(seconds / 3600)}小时`;
    }
  };

  // 处理遮罩层点击
  const handleOverlayClick = () => {
    if (props.canClose) {
      emit('close');
    }
  };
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
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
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

  // 添加新的样式
  .progress-modal {
    &.error {
      .modal-header {
        background: linear-gradient(135deg, #f44336 0%, #d32f2f 100%);
      }
    }

    &.success {
      .modal-header {
        background: linear-gradient(135deg, #4caf50 0%, #388e3c 100%);
      }
    }
  }

  .close-btn {
    position: absolute;
    top: 16px;
    right: 16px;
    background: rgba(255, 255, 255, 0.2);
    border: none;
    color: white;
    font-size: 24px;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;

    &:hover {
      background: rgba(255, 255, 255, 0.3);
    }
  }

  .metrics-info {
    margin-top: 16px;
    padding: 12px;
    background-color: #f8f9fa;
    border-radius: 8px;

    .metric-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
      font-size: 12px;

      &:last-child {
        margin-bottom: 0;
      }

      .metric-label {
        color: #666;
      }

      .metric-value {
        font-weight: bold;
        color: #333;
      }
    }
  }

  // 响应式设计
  @media (max-width: 480px) {
    .progress-modal {
      width: 95%;
      margin: 0 auto;
    }

    .modal-header {
      padding: 16px;

      .header-text h3 {
        font-size: 16px;
      }
    }
  }
</style>
