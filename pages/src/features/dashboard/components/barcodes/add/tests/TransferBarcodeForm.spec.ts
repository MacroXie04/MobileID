import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';

import TransferBarcodeForm from '@dashboard/components/barcodes/add/forms/TransferBarcodeForm.vue';

// The input handler reads e.target.value, so set the textarea value before
// dispatching the native input event.
function typeInto(el: HTMLElement, value: string) {
  (el as HTMLTextAreaElement).value = value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('TransferBarcodeForm', () => {
  it('emits update:html and clear-error when the textarea changes', async () => {
    const wrapper = mount(TransferBarcodeForm);

    typeInto(wrapper.find('textarea').element, '<html>card</html>');
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted('update:html')).toEqual([['<html>card</html>']]);
    expect(wrapper.emitted('clear-error')).toEqual([[]]);
  });

  it('emits submit when the form is submitted', async () => {
    const wrapper = mount(TransferBarcodeForm, { props: { html: 'x' } });

    await wrapper.find('form').trigger('submit');

    expect(wrapper.emitted('submit')).toHaveLength(1);
  });

  it('disables the submit button when html is empty', () => {
    const wrapper = mount(TransferBarcodeForm, { props: { html: '' } });

    // Bound boolean attrs on a custom element render as their stringified value.
    expect(wrapper.find('md-filled-button').attributes('disabled')).toBe('true');
  });

  it('disables the submit button when html is whitespace-only', () => {
    const wrapper = mount(TransferBarcodeForm, { props: { html: '   \n\t' } });

    expect(wrapper.find('md-filled-button').attributes('disabled')).toBe('true');
  });

  it('enables the submit button when html has non-whitespace content', () => {
    const wrapper = mount(TransferBarcodeForm, { props: { html: '<html>' } });

    expect(wrapper.find('md-filled-button').attributes('disabled')).toBe('false');
  });

  it('disables the submit button when loading even with non-empty html', () => {
    const wrapper = mount(TransferBarcodeForm, {
      props: { html: '<html>', loading: true },
    });

    expect(wrapper.find('md-filled-button').attributes('disabled')).toBe('true');
  });

  it('renders the default success banner when success is true', () => {
    const wrapper = mount(TransferBarcodeForm, { props: { success: true } });

    const banner = wrapper.find('.md-banner-success');
    expect(banner.exists()).toBe(true);
    expect(banner.text()).toContain('Dynamic barcode transferred successfully!');
  });

  it('renders a custom success message when provided', () => {
    const wrapper = mount(TransferBarcodeForm, {
      props: { success: true, successMessage: 'Transfer complete' },
    });

    expect(wrapper.find('.md-banner-success').text()).toContain('Transfer complete');
  });

  it('renders the error banner with the error string', () => {
    const wrapper = mount(TransferBarcodeForm, { props: { error: 'Bad HTML' } });

    const banner = wrapper.find('.md-banner-error');
    expect(banner.exists()).toBe(true);
    expect(banner.text()).toContain('Bad HTML');
  });

  it('shows the field-level error text from errors.html', () => {
    const wrapper = mount(TransferBarcodeForm, {
      props: { errors: { html: 'HTML is required' } },
    });

    const errorText = wrapper.find('.error-text');
    expect(errorText.exists()).toBe(true);
    expect(errorText.text()).toBe('HTML is required');
  });
});
