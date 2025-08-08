<template>
  <div
    v-if="drag"
    class="upload-container drag-container"
    @click="emits('trigger-input', fileInputRef)"
    @drop.prevent="emits('drop', $event)"
    @dragover.prevent="emits('drag-over', $event)"
    @dragleave.prevent="emits('drag-leave', $event)"
    :class="{ 'drag-over': isDragOver }"
  >
    <input
      type="file"
      ref="fileInputRef"
      @change="emits('file-change', $event)"
      style="display: none"
      :accept="accept"
    />
    <div>
      <p>点击或拖拽文件到此处上传</p>
      <p class="sub-text">支持的文件类型：{{ acceptText }}</p>
    </div>
  </div>
  <template v-else>
    <input
      type="file"
      ref="fileInputRef"
      @change="emits('file-change', $event)"
      style="display: none"
      :accept="accept"
    />
    <button @click="emits('trigger-input', fileInputRef)" class="upload-button">点击上传</button>
  </template>
</template>

<script setup>
  import { computed, ref } from 'vue';

  const props = defineProps({
    drag: Boolean,
    accept: String,
    isDragOver: Boolean,
    file: Object,
  });

  const emits = defineEmits(['file-change', 'drag-over', 'drag-leave', 'drop', 'trigger-input']);

  const fileInputRef = ref();

  const acceptText = computed(() =>
    props.accept === '*' ? '支持所有文件' : props.accept.replaceAll(',', ' ')
  );
</script>
<style scoped lang="scss">
  $primary-color: #2196f3;
  $danger-color: #f44336;
  $hover-primary: #0b7dda;
  $hover-danger: #d32f2f;
  $border-color: #ccc;
  $background-hover: rgba(33, 150, 243, 0.05);
  $background-drag: rgba(33, 150, 243, 0.1);

  .file-uploader {
    font-family: Arial, sans-serif;
  }

  .upload-container {
    border: 2px dashed $border-color;
    border-radius: 8px;
    padding: 30px;
    text-align: center;
    margin-bottom: 20px;
    transition: all 0.3s ease;

    &.drag-container {
      cursor: pointer;

      &:hover {
        border-color: $primary-color;
        background-color: $background-hover;
      }
    }

    &.button-container {
      border-style: solid;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
  }

  .upload-button {
    padding: 10px 20px;
    background-color: $primary-color;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    transition: background-color 0.3s;

    &:hover {
      background-color: $hover-primary;
    }
  }

  .selected-file {
    margin-top: 10px;
    font-weight: bold;
  }

  .drag-over {
    border-color: $primary-color;
    background-color: $background-drag;
  }

  .sub-text {
    font-size: 0.8em;
    color: #666;
    margin-top: 8px;
  }

  .complete-message {
    margin-top: 20px;
    padding: 10px;
    background-color: #dff0d8;
    color: #3c763d;
    border-radius: 4px;
    text-align: center;
  }

  .error-message {
    margin-top: 20px;
    padding: 10px;
    background-color: #f2dede;
    color: #a94442;
    border-radius: 4px;
    text-align: center;
  }
</style>
