import { ref } from 'vue';

export function useDragAndDrop(onFileDrop) {
  const isDragOver = ref(false);

  const handleDragOver = (e) => {
    e.preventDefault();
    isDragOver.value = true;
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    isDragOver.value = false;
  };

  const handleDrop = (e) => {
    e.preventDefault();
    isDragOver.value = false;
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && onFileDrop) {
      onFileDrop(droppedFile);
    }
  };

  return {
    isDragOver,
    handleDragOver,
    handleDragLeave,
    handleDrop,
  };
}