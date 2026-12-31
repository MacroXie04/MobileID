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
  describe('meta chips', () => {
    it('renders the owner chip when owner is set', () => {
      const wrapper = mountItem({
        barcode: makeBarcode({ owner: 'alice' }),
      });

      expect(wrapper.get('.barcode-meta').text()).toContain('alice');
    });

    it('renders a profile chip with badge icon for DynamicBarcode + profile addon without avatar', () => {
      const wrapper = mountItem({
        barcode: makeBarcode({
          barcode_type: 'DynamicBarcode',
          has_profile_addon: true,
          profile_info: { name: 'Jane Doe', has_avatar: false },
        }),
      });

      // Scope to the meta row so preset chips inside the limit control are excluded.
      const chips = wrapper.get('.barcode-meta').findAll('md-assist-chip');
      const profileChip = chips[chips.length - 1];
      // getProfileLabel returns name when <= 15 chars.
      expect(profileChip.text()).toContain('Jane Doe');
      expect(profileChip.get('md-icon[slot="icon"]').text()).toBe('badge');
    });

    it('renders a profile chip with account_circle icon when the profile has an avatar', () => {
      const wrapper = mountItem({
        barcode: makeBarcode({
          barcode_type: 'DynamicBarcode',
          has_profile_addon: true,
          profile_info: { name: 'Jane Doe', has_avatar: true },
        }),
      });

      const chips = wrapper.get('.barcode-meta').findAll('md-assist-chip');
      const profileChip = chips[chips.length - 1];
      expect(profileChip.get('md-icon[slot="icon"]').text()).toBe('account_circle');
    });

    it('does not render a profile chip when not a DynamicBarcode', () => {
      const wrapper = mountItem({
        barcode: makeBarcode({
          barcode_type: 'Others',
          has_profile_addon: true,
          profile_info: { name: 'Jane Doe', has_avatar: true },
        }),
      });

      expect(wrapper.text()).not.toContain('Jane Doe');
    });
  });

  describe('Set Active button', () => {
    it('is disabled when pullEnabled is true', () => {
      const wrapper = mountItem({ pullEnabled: true });

      expect(wrapper.get('md-filled-tonal-button').attributes('disabled')).toBeDefined();
    });

    it('emits set-active with the barcode on click', async () => {
      const barcode = makeBarcode();
      const wrapper = mountItem({ barcode });

      await wrapper.get('md-filled-tonal-button').trigger('click');

      expect(wrapper.emitted('set-active')).toBeTruthy();
      expect(wrapper.emitted('set-active')![0]).toEqual([barcode]);
    });
  });

  describe('owner action buttons', () => {
    it('emits toggle-share with the barcode when the share button is clicked', async () => {
      const barcode = makeBarcode({ is_owned_by_current_user: true });
      const wrapper = mountItem({ barcode });

      await wrapper.get('md-outlined-button').trigger('click');

      expect(wrapper.emitted('toggle-share')).toBeTruthy();
      expect(wrapper.emitted('toggle-share')![0]).toEqual([barcode]);
    });

    it('emits delete with the barcode when the delete icon button is clicked', async () => {
      const barcode = makeBarcode({ is_owned_by_current_user: true });
      const wrapper = mountItem({ barcode });

      // The increment/decrement icon-buttons live inside the limit control; the
      // delete icon-button is the only one in the card actions row.
      await wrapper.get('.barcode-card-actions md-icon-button').trigger('click');

      expect(wrapper.emitted('delete')).toBeTruthy();
      expect(wrapper.emitted('delete')![0]).toEqual([barcode]);
    });
  });

  describe('re-emitting daily-limit events from the child control', () => {
    it('re-emits update-limit and apply-limit-preset with the same args from the child', () => {
      const barcode = makeBarcode({ is_owned_by_current_user: true });
      const wrapper = mountItem({ barcode });

      const child = wrapper.findComponent(BarcodeDailyLimitControl);
      expect(child.exists()).toBe(true);

      child.vm.$emit('update-limit', barcode, '7');
      child.vm.$emit('apply-limit-preset', barcode, 15);

      expect(wrapper.emitted('update-limit')).toBeTruthy();
      expect(wrapper.emitted('update-limit')![0]).toEqual([barcode, '7']);
      expect(wrapper.emitted('apply-limit-preset')).toBeTruthy();
      expect(wrapper.emitted('apply-limit-preset')![0]).toEqual([barcode, 15]);
    });

    it('re-emits increment-limit, decrement-limit and toggle-unlimited-switch from the child', () => {
      const barcode = makeBarcode({ is_owned_by_current_user: true });
      const wrapper = mountItem({ barcode });

      const child = wrapper.findComponent(BarcodeDailyLimitControl);
      const event = new Event('change');

      child.vm.$emit('increment-limit', barcode);
      child.vm.$emit('decrement-limit', barcode);
      child.vm.$emit('toggle-unlimited-switch', barcode, event);

      expect(wrapper.emitted('increment-limit')![0]).toEqual([barcode]);
      expect(wrapper.emitted('decrement-limit')![0]).toEqual([barcode]);
      expect(wrapper.emitted('toggle-unlimited-switch')![0]).toEqual([barcode, event]);
    });
  });
});
