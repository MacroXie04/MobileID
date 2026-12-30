import { ref } from 'vue';

export function useBarcodeProgress() {
  const showBarcode = ref(false);
  const progressPercent = ref(100);
  let progressInterval: ReturnType<typeof setInterval> | null = null;

  function clearProgressBar() {
    if (progressInterval) {
      clearInterval(progressInterval);
      progressInterval = null;
    }
  }

  function resetDisplayState() {
    clearProgressBar();
    progressPercent.value = 100;
    showBarcode.value = false;
  }

  function startProgressBar(duration = 10000, onComplete: () => void = () => {}) {
    progressPercent.value = 100;
    clearProgressBar();
    const interval = 100;
    const decrement = 100 / (duration / interval);
    progressInterval = setInterval(() => {
      progressPercent.value -= decrement;
      if (progressPercent.value <= 0) {
        progressPercent.value = 0;
        clearProgressBar();
        showBarcode.value = false;
        onComplete();
      }
    }, interval);
  }

  return {
    showBarcode,
    progressPercent,
    clearProgressBar,
    resetDisplayState,
    startProgressBar,
  };
}
