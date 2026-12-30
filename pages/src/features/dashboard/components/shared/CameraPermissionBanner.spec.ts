import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import CameraPermissionBanner from '@dashboard/components/shared/CameraPermissionBanner.vue';

describe('CameraPermissionBanner', () => {
  it('renders default title and description', () => {
    const wrapper = mount(CameraPermissionBanner);

    expect(wrapper.get('.permission-banner-title').text()).toBe('Camera Permission Required');
    expect(wrapper.get('.permission-banner-desc').text()).toBe(
      'Enable camera access to scan barcodes with camera'
    );
  });

  it('renders custom title and description props', () => {
    const wrapper = mount(CameraPermissionBanner, {
      props: {
        title: 'Custom Title',
        description: 'Custom description text',
      },
    });

    expect(wrapper.get('.permission-banner-title').text()).toBe('Custom Title');
    expect(wrapper.get('.permission-banner-desc').text()).toBe('Custom description text');
  });

  it("emits 'request' when the button is clicked", async () => {
    const wrapper = mount(CameraPermissionBanner);

    await wrapper.get('md-filled-tonal-button').trigger('click');

    expect(wrapper.emitted('request')).toHaveLength(1);
  });

  it('shows the idle state when isRequesting is false', () => {
    const wrapper = mount(CameraPermissionBanner, {
      props: { isRequesting: false },
    });

    const button = wrapper.get('md-filled-tonal-button');
    expect(button.text()).toContain('Allow');
    expect(button.attributes('disabled')).toBe('false');
    expect(button.get('md-icon').text()).toBe('videocam');
  });

  it('shows the requesting state when isRequesting is true', () => {
    const wrapper = mount(CameraPermissionBanner, {
      props: { isRequesting: true },
    });

    const button = wrapper.get('md-filled-tonal-button');
    expect(button.text()).toContain('Requesting...');
    expect(button.attributes('disabled')).toBeDefined();
    expect(button.get('md-icon').text()).toBe('hourglass_empty');
  });
});
