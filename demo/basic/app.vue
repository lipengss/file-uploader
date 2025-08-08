<template>
  <div class="container">
    <h1>Basic Upload Demo</h1>
    <FileUploader
      v-model:file-list="fileList"
      list-type="picture"
      :mock-upload="true"
      @onUploading="onUploading"
      @before-upload="beforeUpload"
      @upload-start="uploadStart"
      @upload-success="uploadSuccess"
      @upload-end="uploadEnd"
    />
  </div>
</template>
<script setup lang="ts">
  import { ref, watch } from 'vue';
  import FileUploader from '@/FileUploader.vue';

  const fileList = ref([]);

  const onUploading = data => {
    console.log('onUploading', data);
  };
  const uploadStart = data => {
    console.log('uploadStart', data);
  };
  const uploadSuccess = data => {
    console.log('uploadSuccess', data);
  };
  const uploadEnd = data => {
    console.log('uploadEnd', data);
  };
  const beforeUpload = file => {
    console.log('beforeUpload', file);
  };
  watch(
    fileList,
    (newVal, oldVal) => {
      console.log('fileList', newVal, oldVal);
    },
    { deep: true }
  );
</script>
<style lang="scss" scoped>
  .container {
    width: 500px;
    margin: 0 auto;
  }
</style>
