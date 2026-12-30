import { useRouter } from 'vue-router';
import { formatDate, formatRelativeTime } from '@shared/utils/common/dateUtils';
import SettingsCard from '@dashboard/components/settings/cards/SettingsCard.vue';
import CameraSettingsCard from '@dashboard/components/settings/cards/CameraSettingsCard.vue';
import BarcodesListCard from '@dashboard/components/barcodes/cards/BarcodesListCard.vue';
import AddBarcodeCard from '@dashboard/components/barcodes/cards/AddBarcodeCard.vue';
import DevicesCard from '@dashboard/components/devices/DevicesCard.vue';
import { ProfileTabCard } from '@profile';
import { useDashboardLogic } from '@dashboard/composables/facades/useDashboardLogic';
import { DASHBOARD_TABS } from '../tabs/dashboardTabs';
import '@dashboard/styles/BarcodeDashboard.css';

export const tabs = DASHBOARD_TABS;

export {
  SettingsCard,
  CameraSettingsCard,
  BarcodesListCard,
  AddBarcodeCard,
  DevicesCard,
  ProfileTabCard,
};

export function useBarcodeDashboardViewSetup() {
  const router = useRouter();

  return {
    router,
    formatDate,
    formatRelativeTime,
    ...useDashboardLogic(),
  };
}
