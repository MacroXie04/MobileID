import { beforeEach, describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import BarcodeFilterBar from '@dashboard/components/barcodes/list/components/BarcodeFilterBar.vue';

function mountBar(props: Record<string, unknown> = {}) {
  return mount(BarcodeFilterBar, {
    props: {
      filterType: 'All',
      ownedOnly: false,
      ...props,
    },
  });
}

describe('BarcodeFilterBar', () => {
  let wrapper: ReturnType<typeof mountBar>;

  beforeEach(() => {
    wrapper = mountBar();
  });

  // DOM order: [0] All, [1] Dynamic, [2] Static, [3] Owned only.
  const chips = () => wrapper.findAll('md-filter-chip');

  it('renders four filter chips', () => {
    expect(chips()).toHaveLength(4);
  });

  it("emits update-filter with 'All' when the All chip is clicked", async () => {
    await chips()[0].trigger('click');

    expect(wrapper.emitted('update-filter')).toBeTruthy();
    expect(wrapper.emitted('update-filter')![0]).toEqual(['All']);
  });

  it("emits update-filter with 'Dynamic' when the Dynamic chip is clicked", async () => {
    await chips()[1].trigger('click');

    expect(wrapper.emitted('update-filter')![0]).toEqual(['Dynamic']);
  });

  it("emits update-filter with 'Static' when the Static chip is clicked", async () => {
    await chips()[2].trigger('click');

    expect(wrapper.emitted('update-filter')![0]).toEqual(['Static']);
  });

  it('emits toggle-owned (no payload) when the owned chip is clicked', async () => {
    await chips()[3].trigger('click');

    expect(wrapper.emitted('toggle-owned')).toBeTruthy();
    expect(wrapper.emitted('toggle-owned')![0]).toEqual([]);
    // The owned chip does not emit update-filter.
    expect(wrapper.emitted('update-filter')).toBeFalsy();
  });

  it('marks only the chip matching filterType as selected', async () => {
    // The :selected boolean binding renders as the string "true"/"false".
    // Default filterType 'All' -> first chip selected.
    expect(chips()[0].attributes('selected')).toBe('true');
    expect(chips()[1].attributes('selected')).toBe('false');
    expect(chips()[2].attributes('selected')).toBe('false');

    await wrapper.setProps({ filterType: 'Dynamic' });
    expect(chips()[0].attributes('selected')).toBe('false');
    expect(chips()[1].attributes('selected')).toBe('true');

    await wrapper.setProps({ filterType: 'Static' });
    expect(chips()[2].attributes('selected')).toBe('true');
    expect(chips()[1].attributes('selected')).toBe('false');
  });

  it('reflects ownedOnly on the owned chip selected state', async () => {
    expect(chips()[3].attributes('selected')).toBe('false');

    await wrapper.setProps({ ownedOnly: true });
    expect(chips()[3].attributes('selected')).toBe('true');
  });
});
