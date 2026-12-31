import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import BarcodesEmptyState from '@dashboard/components/barcodes/list/components/BarcodesEmptyState.vue';

describe('BarcodesEmptyState', () => {
  it('renders the no-results state when there are no active filters', () => {
    const wrapper = mount(BarcodesEmptyState, {
      props: { hasActiveFilters: false },
    });

    expect(wrapper.get('h3').text()).toBe('No barcodes found');
    expect(wrapper.get('p').text()).toBe('Add your first barcode to get started.');
  });

  it('renders the filtered state when there are active filters', () => {
    const wrapper = mount(BarcodesEmptyState, {
      props: { hasActiveFilters: true },
    });

    expect(wrapper.get('h3').text()).toBe('No barcodes match your filters');
    expect(wrapper.get('p').text()).toBe('Try clearing filters or selecting a different type.');
  });
});
