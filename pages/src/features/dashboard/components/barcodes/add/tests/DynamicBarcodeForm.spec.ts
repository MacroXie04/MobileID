import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import DynamicBarcodeForm from '@dashboard/components/barcodes/add/forms/DynamicBarcodeForm.vue';

// The component reads the typed value off the event target (e.target.value), so we
// set the value on the underlying DOM node before dispatching the native input/change
// event. md-* elements are real custom elements (vitest isCustomElement), so the
// custom element itself is the event target.
function typeInto(el: HTMLElement, value: string, eventName = 'input') {
  (el as HTMLInputElement).value = value;
  el.dispatchEvent(new Event(eventName, { bubbles: true }));
}

describe('DynamicBarcodeForm', () => {
  it('emits update:barcode and clear-error(barcode) when the barcode field changes', async () => {
    const wrapper = mount(DynamicBarcodeForm);
    const fields = wrapper.findAll('md-outlined-text-field');

    typeInto(fields[0].element, '12345678901234');
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:barcode')).toEqual([['12345678901234']]);
    expect(wrapper.emitted('clear-error')).toEqual([['barcode']]);
  });

  it('emits update:name and clear-error(name) when the name field changes', async () => {
    const wrapper = mount(DynamicBarcodeForm);
    const fields = wrapper.findAll('md-outlined-text-field');

    typeInto(fields[1].element, 'Jane Doe');
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:name')).toEqual([['Jane Doe']]);
    expect(wrapper.emitted('clear-error')).toEqual([['name']]);
  });

  it('emits update:informationId and clear-error(information_id) when the student id changes', async () => {
    const wrapper = mount(DynamicBarcodeForm);
    const fields = wrapper.findAll('md-outlined-text-field');

    typeInto(fields[2].element, 'STU-001');
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:informationId')).toEqual([['STU-001']]);
    expect(wrapper.emitted('clear-error')).toEqual([['information_id']]);
  });

  it('emits update:avatar and clear-error(avatar) when the avatar textarea changes', async () => {
    const wrapper = mount(DynamicBarcodeForm);
    const textarea = wrapper.find('textarea');

    typeInto(textarea.element, 'data:image/png;base64,abc');
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:avatar')).toEqual([['data:image/png;base64,abc']]);
    expect(wrapper.emitted('clear-error')).toEqual([['avatar']]);
  });

  it('emits update:gender from the gender select change event', async () => {
    const wrapper = mount(DynamicBarcodeForm);
    const select = wrapper.find('md-outlined-select');

    typeInto(select.element, 'Female', 'change');
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:gender')).toEqual([['Female']]);
  });

  it('emits submit when the form is submitted', async () => {
    const wrapper = mount(DynamicBarcodeForm);

    await wrapper.find('form').trigger('submit');

    expect(wrapper.emitted('submit')).toHaveLength(1);
  });

  it('renders the default success banner when success is true', () => {
    const wrapper = mount(DynamicBarcodeForm, { props: { success: true } });

    const banner = wrapper.find('.md-banner-success');
    expect(banner.exists()).toBe(true);
    expect(banner.text()).toContain('Dynamic barcode created successfully!');
  });

  it('renders a custom success message when provided', () => {
    const wrapper = mount(DynamicBarcodeForm, {
      props: { success: true, successMessage: 'All done!' },
    });

    expect(wrapper.find('.md-banner-success').text()).toContain('All done!');
  });

  it('does not render the success banner when success is false', () => {
    const wrapper = mount(DynamicBarcodeForm, { props: { success: false } });

    expect(wrapper.find('.md-banner-success').exists()).toBe(false);
  });

  it('renders the error banner with the error string', () => {
    const wrapper = mount(DynamicBarcodeForm, { props: { error: 'Something broke' } });

    const banner = wrapper.find('.md-banner-error');
    expect(banner.exists()).toBe(true);
    expect(banner.text()).toContain('Something broke');
  });

  it('disables the submit button when loading is true', () => {
    const wrapper = mount(DynamicBarcodeForm, { props: { loading: true } });

    // Bound boolean attrs on a custom element render as their stringified value.
    expect(wrapper.find('md-filled-button').attributes('disabled')).toBe('true');
  });

  it('does not disable the submit button when loading is false', () => {
    const wrapper = mount(DynamicBarcodeForm, { props: { loading: false } });

    expect(wrapper.find('md-filled-button').attributes('disabled')).toBe('false');
  });
});
