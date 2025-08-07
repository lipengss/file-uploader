<template>
  <div class="container">
    <h1>Basic Upload Demo</h1>
    <FileUploader
      v-model:file-list="fileList"
      list-type="text"
      :drag="false"
      @onUploading="onUploading"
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
