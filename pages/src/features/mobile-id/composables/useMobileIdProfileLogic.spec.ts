import { describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { useMobileIdProfileLogic } from '@mobile-id/composables/useMobileIdProfileLogic';

// No lifecycle hooks in this composable, so call it directly. The composable
// runs toRefs(props) internally, so pass a reactive props object like Vue would.
describe('useMobileIdProfileLogic', () => {
  it('shows the avatar when avatarSrc is set and initials are not forced', () => {
    const emit = vi.fn();
    const logic = useMobileIdProfileLogic(
      reactive({ avatarSrc: 'https://example.com/a.png' }),
      emit
    );

    expect(logic.shouldShowAvatar.value).toBeTruthy();
    expect(logic.showInitials.value).toBe(false);
  });

  it('falls back to initials after an image error', () => {
    const emit = vi.fn();
    const logic = useMobileIdProfileLogic(
      reactive({ avatarSrc: 'https://example.com/a.png' }),
      emit
    );

    logic.handleImageError();

    expect(logic.showInitials.value).toBe(true);
    expect(logic.shouldShowAvatar.value).toBeFalsy();
  });

  it('does not show the avatar when avatarSrc is empty', () => {
    const emit = vi.fn();
    const logic = useMobileIdProfileLogic(reactive({ avatarSrc: '' }), emit);

    expect(logic.shouldShowAvatar.value).toBeFalsy();
  });

  it('emits "generate" exactly once when handleGenerate runs', () => {
    const emit = vi.fn();
    const logic = useMobileIdProfileLogic(reactive({ avatarSrc: '' }), emit);

    logic.handleGenerate();

    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith('generate');
  });

  it('exposes getInitials as a function', () => {
    const logic = useMobileIdProfileLogic(reactive({ avatarSrc: '' }), vi.fn());

    expect(typeof logic.getInitials).toBe('function');
    // Exercise the real (unmocked) helper to confirm it is wired through.
    expect(logic.getInitials('Test User')).toBe('TU');
  });
});
