import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import BarcodeDailyLimitControl from '@dashboard/components/barcodes/list/components/BarcodeDailyLimitControl.vue';

// Minimal Barcode-ish fixture; cast as any because the template only reads
// daily_usage_limit and the emits pass the whole object straight through.
function makeBarcode(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    barcode: '123456',
    barcode_type: 'DynamicBarcode',
    daily_usage_limit: 5,
    ...overrides,
  } as any;
}

function mountControl(props: Record<string, unknown> = {}) {
  const barcode = (props.barcode as any) ?? makeBarcode();
  return mount(BarcodeDailyLimitControl, {
    props: {
      barcode,
      updating: false,
      ...props,
    },
  });
}

describe('BarcodeDailyLimitControl', () => {
  describe('unlimited state (daily_usage_limit === 0)', () => {
    let wrapper: ReturnType<typeof mountControl>;
    const barcode = makeBarcode({ daily_usage_limit: 0 });

    beforeEach(() => {
      wrapper = mountControl({ barcode });
    });

    it("shows the 'Unlimited' label", () => {
      expect(wrapper.find('.toggle-label').text()).toBe('Unlimited');
    });

    it('marks the switch as selected', () => {
      // The :selected boolean binding renders as the string "true"/"false".
      expect(wrapper.find('md-switch').attributes('selected')).toBe('true');
    });

    it('does not render the expand controls row', () => {
      expect(wrapper.find('.limit-controls-row').exists()).toBe(false);
    });
  });

  describe('limited state (daily_usage_limit === 5)', () => {
    let wrapper: ReturnType<typeof mountControl>;
    let barcode: ReturnType<typeof makeBarcode>;

    beforeEach(() => {
      barcode = makeBarcode({ daily_usage_limit: 5 });
      wrapper = mountControl({ barcode });
    });

    it("shows the '5/day' label", () => {
      expect(wrapper.find('.toggle-label').text()).toBe('5/day');
    });

    it('does not mark the switch as selected', () => {
      expect(wrapper.find('md-switch').attributes('selected')).toBe('false');
    });

    it('renders the expand controls row', () => {
      expect(wrapper.find('.limit-controls-row').exists()).toBe(true);
    });

    it('emits toggle-unlimited-switch with (barcode, event) on switch change', async () => {
      await wrapper.find('md-switch').trigger('change');

      const emitted = wrapper.emitted('toggle-unlimited-switch');
      expect(emitted).toBeTruthy();
      // The emitted barcode is the reactive prop proxy of our fixture.
      expect(emitted![0][0]).toStrictEqual(barcode);
      expect(emitted![0][1]).toBeInstanceOf(Event);
    });

    it('emits decrement-limit with (barcode) from the first icon button', async () => {
      const buttons = wrapper.findAll('md-icon-button');
      await buttons[0].trigger('click');

      const emitted = wrapper.emitted('decrement-limit');
      expect(emitted).toBeTruthy();
      expect(emitted![0]).toStrictEqual([barcode]);
    });

    it('emits increment-limit with (barcode) from the second icon button', async () => {
      const buttons = wrapper.findAll('md-icon-button');
      await buttons[1].trigger('click');

      const emitted = wrapper.emitted('increment-limit');
      expect(emitted).toBeTruthy();
      expect(emitted![0]).toStrictEqual([barcode]);
    });

    it('emits update-limit with (barcode, value) on text-field input', async () => {
      const field = wrapper.find('md-outlined-text-field');
      (field.element as HTMLInputElement).value = '12';
      await field.trigger('input');

      const emitted = wrapper.emitted('update-limit');
      expect(emitted).toBeTruthy();
      expect(emitted![0][0]).toStrictEqual(barcode);
      expect(emitted![0][1]).toBe('12');
    });

    it('emits apply-limit-preset with (barcode, 10|15|20) from the preset chips', async () => {
      const chips = wrapper.findAll('.limit-presets md-assist-chip');
      expect(chips).toHaveLength(3);

      await chips[0].trigger('click');
      await chips[1].trigger('click');
      await chips[2].trigger('click');

      const emitted = wrapper.emitted('apply-limit-preset');
      expect(emitted).toBeTruthy();
      expect(emitted![0]).toStrictEqual([barcode, 10]);
      expect(emitted![1]).toStrictEqual([barcode, 15]);
      expect(emitted![2]).toStrictEqual([barcode, 20]);
    });
  });

  describe('updating flag', () => {
    it('renders md-circular-progress when updating is true', () => {
      const wrapper = mountControl({
        barcode: makeBarcode({ daily_usage_limit: 5 }),
        updating: true,
      });

      expect(wrapper.find('md-circular-progress').exists()).toBe(true);
    });

    it('does not render md-circular-progress when updating is false', () => {
      const wrapper = mountControl({
        barcode: makeBarcode({ daily_usage_limit: 5 }),
        updating: false,
      });

      expect(wrapper.find('md-circular-progress').exists()).toBe(false);
    });
  });
});
