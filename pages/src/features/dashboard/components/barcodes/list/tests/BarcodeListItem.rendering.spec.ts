import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import BarcodeListItem from '@dashboard/components/barcodes/list/components/BarcodeListItem.vue';
import BarcodeDailyLimitControl from '@dashboard/components/barcodes/list/components/BarcodeDailyLimitControl.vue';
import type { Barcode } from '@barcode';

function makeBarcode(overrides: Partial<Barcode> = {}): Barcode {
  return {
    id: 1,
    barcode_uuid: 'uuid-1',
    barcode: '1234567890',
    barcode_type: 'Others',
    has_profile_addon: false,
    is_owned_by_current_user: true,
    share_with_others: false,
    daily_usage_limit: 5,
    usage_count: 42,
    last_used: null,
    ...overrides,
  } as any;
}

function mountItem(props: Record<string, unknown> = {}) {
  return mount(BarcodeListItem, {
    props: {
      barcode: makeBarcode(),
      isActive: false,
      pullEnabled: false,
      updating: false,
      ...props,
    },
  });
}

describe('BarcodeListItem', () => {
  describe('header rendering via real helpers', () => {
    it('renders the title, type label and display id for a static (Others) barcode', () => {
      const wrapper = mountItem({
        barcode: makeBarcode({ barcode_type: 'Others', barcode: 'ABCDEF7890' }),
      });

      expect(wrapper.get('.barcode-title').text()).toBe('Barcode');
      expect(wrapper.get('.barcode-type-label').text()).toBe('Static');
      // getBarcodeDisplayId for 'Others': "Barcode ending with <last4>"
      expect(wrapper.get('.barcode-id').text()).toBe('Barcode ending with 7890');
    });

    it('renders dynamic title/label/id for a DynamicBarcode', () => {
      const wrapper = mountItem({
        barcode: makeBarcode({ barcode_type: 'DynamicBarcode', barcode: 'XYZ9876543' }),
      });

      expect(wrapper.get('.barcode-title').text()).toBe('Dynamic Barcode');
      expect(wrapper.get('.barcode-type-label').text()).toBe('Dynamic');
      expect(wrapper.get('.barcode-id').text()).toBe('Dynamic •••• 6543');
    });
  });

  describe('active state', () => {
    it('adds is-active class, shows Active badge, and hides Set Active when isActive', () => {
      const wrapper = mountItem({ isActive: true });

      expect(wrapper.get('article').classes()).toContain('is-active');
      const badge = wrapper.get('.active-badge');
      expect(badge.text()).toContain('Active');
      // Set Active button is v-if="!isActive"
      expect(wrapper.find('md-filled-tonal-button').exists()).toBe(false);
    });

    it('shows the Set Active button and no badge when not active', () => {
      const wrapper = mountItem({ isActive: false });

      expect(wrapper.get('article').classes()).not.toContain('is-active');
      expect(wrapper.find('.active-badge').exists()).toBe(false);
      expect(wrapper.get('md-filled-tonal-button').text()).toContain('Set Active');
    });
  });

  describe('shared (not owned) barcodes', () => {
    it('adds is-shared class, shows the Shared chip, and hides owner-only controls', () => {
      const wrapper = mountItem({
        barcode: makeBarcode({ is_owned_by_current_user: false }),
      });

      expect(wrapper.get('article').classes()).toContain('is-shared');
      expect(wrapper.text()).toContain('Shared with you');

      // Daily-limit control is v-if="barcode.is_owned_by_current_user"
      expect(wrapper.findComponent(BarcodeDailyLimitControl).exists()).toBe(false);
      // Share (md-outlined-button) and delete (md-icon-button) are owner-only.
      expect(wrapper.find('md-outlined-button').exists()).toBe(false);
      expect(wrapper.find('md-icon-button').exists()).toBe(false);
    });

    it('renders the daily-limit control and owner controls when owned', () => {
      const wrapper = mountItem({
        barcode: makeBarcode({ is_owned_by_current_user: true }),
      });

      expect(wrapper.get('article').classes()).not.toContain('is-shared');
      expect(wrapper.findComponent(BarcodeDailyLimitControl).exists()).toBe(true);
      expect(wrapper.find('md-outlined-button').exists()).toBe(true);
      expect(wrapper.find('md-icon-button').exists()).toBe(true);
    });
  });
});
