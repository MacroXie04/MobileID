import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';

const { mockBack, mockPush } = vi.hoisted(() => ({
  mockBack: vi.fn(),
  mockPush: vi.fn(),
}));
vi.mock('vue-router', () => ({
  useRouter: () => ({ back: mockBack, push: mockPush }),
  useRoute: () => ({}),
}));

// Import after mocks are registered.
import PrivacyView from '@auth/views/privacy/PrivacyView.vue';

const originalHistoryLength = window.history.length;

function setHistoryLength(value: number) {
  Object.defineProperty(window.history, 'length', {
    configurable: true,
    value,
  });
}

describe('PrivacyView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    setHistoryLength(originalHistoryLength);
  });

  it('renders the back control', () => {
    const wrapper = mount(PrivacyView);

    const back = wrapper.get('.privacy-footer a');
    expect(back.text()).toContain('Back to catcard.online');
  });

  it('calls router.back() (and not push) when there is navigable history', async () => {
    setHistoryLength(3);
    const wrapper = mount(PrivacyView);

    await wrapper.get('.privacy-footer a').trigger('click');

    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('falls back to router.push("/") when there is no history to go back to', async () => {
    setHistoryLength(1);
    const wrapper = mount(PrivacyView);

    await wrapper.get('.privacy-footer a').trigger('click');

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/');
    expect(mockBack).not.toHaveBeenCalled();
  });
});
