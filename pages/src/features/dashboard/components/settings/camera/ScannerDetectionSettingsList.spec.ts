import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import ScannerDetectionSettingsList from '@dashboard/components/settings/camera/ScannerDetectionSettingsList.vue';

// Build a MediaDeviceInfo-shaped object. md-* are real custom elements in the
// component but unregistered in jsdom, so `selected`/`value` are plain JS props.
function makeCamera(deviceId: string, label: string): MediaDeviceInfo {
  return {
    deviceId,
    label,
    kind: 'videoinput',
    groupId: `group-${deviceId}`,
    toJSON() {
      return {};
    },
  } as any;
}

function mountList(props: Record<string, unknown> = {}) {
  return mount(ScannerDetectionSettingsList, {
    props: {
      scannerDetectionEnabled: true,
      hasCameraPermission: true,
      cameras: [],
      selectedCameraId: '',
      ...props,
    },
  });
}

describe('ScannerDetectionSettingsList', () => {
  describe('scanner detection switch', () => {
    it('emits update-scanner-detection with e.target.selected on @change', async () => {
      const wrapper = mountList({ scannerDetectionEnabled: false });

      const sw = wrapper.get('md-switch');
      (sw.element as any).selected = true;
      await sw.trigger('change');

      expect(wrapper.emitted('update-scanner-detection')).toBeTruthy();
      expect(wrapper.emitted('update-scanner-detection')![0]).toEqual([true]);
    });

    it('reflects the scannerDetectionEnabled prop on the switch selected attribute', () => {
      const wrapper = mountList({ scannerDetectionEnabled: true });

      const sw = wrapper.get('md-switch');
      // bound via :selected so it lands as an attribute on the unregistered element
      expect(sw.attributes('selected')).toBeDefined();
    });

    it('disables the switch and shows the permission-required text when hasCameraPermission is false', () => {
      const wrapper = mountList({ hasCameraPermission: false });

      const sw = wrapper.get('md-switch');
      expect(sw.attributes('disabled')).toBeDefined();
      expect(wrapper.text()).toContain('Camera permission required to enable this feature');
      // First list item carries the disabled-item class.
      const firstItem = wrapper.findAll('md-list-item')[0];
      expect(firstItem.classes()).toContain('disabled-item');
    });

    it('shows the active supporting text when permission is granted', () => {
      const wrapper = mountList({ hasCameraPermission: true });

      expect(wrapper.text()).toContain('Auto-display barcode when scanner is detected');
      expect(wrapper.text()).not.toContain('Camera permission required');
    });
  });

  describe('camera select', () => {
    it('renders one option per camera and emits camera-change with e.target.value on @change', async () => {
      const cameras = [makeCamera('cam-1', 'Front'), makeCamera('cam-2', 'Back')];
      const wrapper = mountList({ cameras, selectedCameraId: 'cam-1' });

      const options = wrapper.findAll('md-select-option');
      expect(options).toHaveLength(2);
      expect(options[0].attributes('value')).toBe('cam-1');
      expect(options[1].attributes('value')).toBe('cam-2');

      const select = wrapper.get('md-outlined-select');
      (select.element as any).value = 'cam-2';
      await select.trigger('change');

      expect(wrapper.emitted('camera-change')).toBeTruthy();
      expect(wrapper.emitted('camera-change')![0]).toEqual(['cam-2']);
    });

    it('renders the select-camera supporting text when cameras exist', () => {
      const wrapper = mountList({ cameras: [makeCamera('cam-1', 'Front')] });

      expect(wrapper.text()).toContain('Select which camera to use for detection');
      expect(wrapper.find('span.no-camera-text').exists()).toBe(false);
    });

    it('renders the No cameras fallback span and supporting text when cameras is empty', () => {
      const wrapper = mountList({ cameras: [] });

      expect(wrapper.find('md-outlined-select').exists()).toBe(false);
      const fallback = wrapper.get('span.no-camera-text');
      expect(fallback.text()).toBe('No cameras');
      expect(wrapper.text()).toContain('No cameras available');
    });

    it('disables the select when scanner detection is off', () => {
      const wrapper = mountList({
        cameras: [makeCamera('cam-1', 'Front')],
        scannerDetectionEnabled: false,
      });

      expect(wrapper.get('md-outlined-select').attributes('disabled')).toBeDefined();
    });
  });

  describe('formatCameraLabel (covered indirectly via rendered option headlines)', () => {
    it('truncates labels longer than 20 chars to 17 chars + ellipsis', () => {
      const longLabel = 'This is a very long camera label that exceeds limit';
      const wrapper = mountList({ cameras: [makeCamera('cam-1', longLabel)] });

      const headline = wrapper.get('md-select-option div[slot="headline"]');
      expect(headline.text()).toBe(longLabel.substring(0, 17) + '...');
      expect(headline.text()).toHaveLength(20);
    });

    it('leaves short labels unchanged', () => {
      const wrapper = mountList({ cameras: [makeCamera('cam-1', 'FaceTime HD')] });

      const headline = wrapper.get('md-select-option div[slot="headline"]');
      expect(headline.text()).toBe('FaceTime HD');
    });

    it('falls back to "Camera <index+1>" when the label is empty', () => {
      const cameras = [makeCamera('cam-1', ''), makeCamera('cam-2', '')];
      const wrapper = mountList({ cameras });

      const headlines = wrapper.findAll('md-select-option div[slot="headline"]');
      expect(headlines[0].text()).toBe('Camera 1');
      expect(headlines[1].text()).toBe('Camera 2');
    });
  });
});
