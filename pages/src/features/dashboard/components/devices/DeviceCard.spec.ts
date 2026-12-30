import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';

import DeviceCard from '@dashboard/components/devices/DeviceCard.vue';
import type { Device } from '@dashboard/types/dashboard';

function makeDevice(overrides: Partial<Device> = {}): Device {
  return {
    id: 7,
    device_name: 'My Phone',
    device_type: 'mobile',
    ip_address: '203.0.113.5',
    created_at: '2026-05-01T00:00:00Z',
    expires_at: '2026-06-05T00:00:00Z',
    is_current: false,
    ...overrides,
  };
}

function mountCard(props: Record<string, unknown> = {}) {
  return mount(DeviceCard, {
    props: {
      device: makeDevice(),
      isCurrent: false,
      revoking: null,
      getDeviceIcon: vi.fn(() => 'smartphone'),
      formatRelativeTime: vi.fn(() => '1 hour ago'),
      formatExpirationTime: vi.fn(() => 'Expires in 6 days'),
      ...props,
    },
  });
}

describe('DeviceCard', () => {
  it('renders the icon from getDeviceIcon(device.device_type)', () => {
    const getDeviceIcon = vi.fn(() => 'smartphone');
    const device = makeDevice({ device_type: 'tablet' });
    const wrapper = mountCard({ device, getDeviceIcon });

    expect(getDeviceIcon).toHaveBeenCalledWith('tablet');
    expect(wrapper.get('.device-icon-wrapper').text()).toContain('smartphone');
  });

  it('renders the device name', () => {
    const wrapper = mountCard({ device: makeDevice({ device_name: 'Work Laptop' }) });
    expect(wrapper.get('.device-name').text()).toContain('Work Laptop');
  });

  describe('when isCurrent is true', () => {
    it('applies the current-device class, shows the Current chip and "Logged in" text, and hides the revoke button', () => {
      const wrapper = mountCard({
        isCurrent: true,
        formatRelativeTime: vi.fn(() => '1 hour ago'),
      });

      expect(wrapper.get('.device-card').classes()).toContain('current-device');
      expect(wrapper.find('.current-badge').exists()).toBe(true);
      expect(wrapper.get('.current-badge').text()).toContain('Current');
      expect(wrapper.text()).toContain('Logged in 1 hour ago');
      expect(wrapper.find('.revoke-button').exists()).toBe(false);
    });
  });

  describe('when isCurrent is false', () => {
    it('omits the current-device class and the Current chip', () => {
      const wrapper = mountCard({ isCurrent: false });

      expect(wrapper.get('.device-card').classes()).not.toContain('current-device');
      expect(wrapper.find('.current-badge').exists()).toBe(false);
    });

    it('shows the revoke button and emits "revoke" with device.id on click', async () => {
      const device = makeDevice({ id: 42 });
      const wrapper = mountCard({ isCurrent: false, device });

      const button = wrapper.find('.revoke-button');
      expect(button.exists()).toBe(true);

      await button.trigger('click');

      expect(wrapper.emitted('revoke')).toBeTruthy();
      expect(wrapper.emitted('revoke')?.[0]).toEqual([42]);
    });

    it('shows the relative-time text without the "Logged in" prefix', () => {
      const wrapper = mountCard({
        isCurrent: false,
        formatRelativeTime: vi.fn(() => '2 days ago'),
      });

      expect(wrapper.text()).toContain('2 days ago');
      expect(wrapper.text()).not.toContain('Logged in');
    });
  });

  describe('ip_address detail', () => {
    it('shows the ip detail when device.ip_address is present', () => {
      const wrapper = mountCard({ device: makeDevice({ ip_address: '198.51.100.9' }) });
      expect(wrapper.text()).toContain('198.51.100.9');
    });

    it('hides the ip detail when device.ip_address is absent', () => {
      const wrapper = mountCard({ device: makeDevice({ ip_address: null }) });
      // location_on icon only renders inside the ip detail-item span.
      expect(wrapper.text()).not.toContain('location_on');
    });
  });

  describe('expiration', () => {
    it('renders formatExpirationTime(device.expires_at)', () => {
      const formatExpirationTime = vi.fn(() => 'Expires in 6 days');
      const device = makeDevice({ expires_at: '2027-01-01T00:00:00Z' });
      const wrapper = mountCard({ device, formatExpirationTime });

      expect(formatExpirationTime).toHaveBeenCalledWith('2027-01-01T00:00:00Z');
      expect(wrapper.get('.detail-item.expiration').text()).toContain('Expires in 6 days');
    });
  });

  describe('revoke button state', () => {
    it('disables the revoke button when revoking is not null', () => {
      const wrapper = mountCard({ isCurrent: false, revoking: 'all' });
      // md-icon-button is a custom element, so :disabled serializes to the
      // attribute string rather than being added/removed.
      expect(wrapper.get('.revoke-button').attributes('disabled')).toBe('true');
    });

    it('enables the revoke button when revoking is null', () => {
      const wrapper = mountCard({ isCurrent: false, revoking: null });
      expect(wrapper.get('.revoke-button').attributes('disabled')).toBe('false');
    });

    it('shows the hourglass_top icon when revoking === device.id', () => {
      const device = makeDevice({ id: 9 });
      const wrapper = mountCard({ isCurrent: false, device, revoking: 9 });
      expect(wrapper.get('.revoke-button').text()).toContain('hourglass_top');
      expect(wrapper.get('.revoke-button').text()).not.toContain('logout');
    });

    it('shows the logout icon when revoking is not this device id', () => {
      const device = makeDevice({ id: 9 });
      const wrapper = mountCard({ isCurrent: false, device, revoking: null });
      expect(wrapper.get('.revoke-button').text()).toContain('logout');
      expect(wrapper.get('.revoke-button').text()).not.toContain('hourglass_top');
    });
  });
});
