import { onUnmounted, ref } from 'vue';

export type AutoSaveStatusType = 'info' | 'success' | 'error';

export function useAutoSaveNotifications(successToastDuration: number, errorToastDuration: number) {
  const toastTimer = ref<ReturnType<typeof setTimeout> | null>(null);
  const autoSaveStatus = ref({ show: false, type: 'info', message: '' });

  function hideToast() {
    autoSaveStatus.value.show = false;
    if (toastTimer.value) clearTimeout(toastTimer.value);
  }

  function showToast(type: AutoSaveStatusType, message: string) {
    autoSaveStatus.value = { show: true, type, message };
    if (toastTimer.value) clearTimeout(toastTimer.value);
    const duration = type === 'error' ? errorToastDuration : successToastDuration;
    toastTimer.value = setTimeout(() => {
      autoSaveStatus.value.show = false;
    }, duration);
  }

  onUnmounted(() => {
    if (toastTimer.value) clearTimeout(toastTimer.value);
  });

  return { autoSaveStatus, showToast, hideToast };
}
