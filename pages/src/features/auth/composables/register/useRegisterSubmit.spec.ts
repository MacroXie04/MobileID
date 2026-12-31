import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive, ref } from 'vue';
import { useRegisterSubmit } from '@auth/composables/register/useRegisterSubmit';
import { ApiError } from '@shared/api/services/client';

const { mockRegister } = vi.hoisted(() => ({
  mockRegister: vi.fn(),
}));

vi.mock('@auth', () => ({
  register: (...args: unknown[]) => mockRegister(...args),
}));

vi.mock('@shared/api/services/client', () => ({
  ApiError: class ApiError extends Error {
    status: number;
    data: unknown;
    constructor(message: string, status: number, data: unknown) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.data = data;
    }
  },
}));

vi.mock('@shared/utils/services/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

type Deps = Parameters<typeof useRegisterSubmit>[0];

function buildDeps(overrides: Partial<Deps> = {}) {
  const formData = ref({ username: 'newuser', password: 'pass123' });
  const errors = reactive<Record<string, string>>({});
  const loading = ref(false);
  const router = { push: vi.fn() };
  const validateForm = vi.fn().mockReturnValue(true);
  const setServerErrors = vi.fn();
  const setGeneralError = vi.fn();

  const deps = {
    formData,
    errors,
    loading,
    router,
    validateForm,
    setServerErrors,
    setGeneralError,
    ...overrides,
  } as unknown as Deps;

  // Return the merged values from deps so overrides are reflected.
  return {
    deps,
    formData: deps.formData,
    errors: deps.errors,
    loading: deps.loading,
    router: deps.router,
    validateForm: deps.validateForm,
    setServerErrors: deps.setServerErrors,
    setGeneralError: deps.setGeneralError,
  };
}

describe('useRegisterSubmit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns early without calling register when loading is already true', async () => {
    const ctx = buildDeps({ loading: ref(true) });
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(mockRegister).not.toHaveBeenCalled();
    expect(ctx.validateForm).not.toHaveBeenCalled();
  });

  it('does not call register when validateForm returns false', async () => {
    const ctx = buildDeps({ validateForm: vi.fn().mockReturnValue(false) });
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.validateForm).toHaveBeenCalledWith(ctx.formData.value);
    expect(mockRegister).not.toHaveBeenCalled();
    expect(ctx.loading.value).toBe(false);
  });

  it('clears existing errors and navigates to login on a successful registration', async () => {
    mockRegister.mockResolvedValueOnce({ success: true });
    const ctx = buildDeps();
    ctx.errors.username = 'stale error';
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(mockRegister).toHaveBeenCalledWith(ctx.formData.value);
    expect(ctx.errors.username).toBeUndefined();
    expect(ctx.router.push).toHaveBeenCalledWith({
      path: '/login',
      query: { registered: 'true' },
    });
    expect(ctx.loading.value).toBe(false);
  });

  it('calls setServerErrors when the response is unsuccessful and carries field errors', async () => {
    const fieldErrors = { username: ['Already taken'] };
    mockRegister.mockResolvedValueOnce({ success: false, errors: fieldErrors });
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setServerErrors).toHaveBeenCalledWith(fieldErrors);
    expect(ctx.setGeneralError).not.toHaveBeenCalled();
    expect(ctx.router.push).not.toHaveBeenCalled();
  });

  it('uses detail for the general error on an unsuccessful response without field errors', async () => {
    mockRegister.mockResolvedValueOnce({ success: false, detail: 'Detail wins' });
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setGeneralError).toHaveBeenCalledWith('Detail wins');
    expect(ctx.setServerErrors).not.toHaveBeenCalled();
  });

  it('falls back to message then a default for an unsuccessful response without detail', async () => {
    mockRegister.mockResolvedValueOnce({ success: false, message: 'Message wins' });
    const ctxA = buildDeps();
    await useRegisterSubmit(ctxA.deps).handleSubmit();
    expect(ctxA.setGeneralError).toHaveBeenCalledWith('Message wins');

    mockRegister.mockResolvedValueOnce({ success: false });
    const ctxB = buildDeps();
    await useRegisterSubmit(ctxB.deps).handleSubmit();
    expect(ctxB.setGeneralError).toHaveBeenCalledWith(
      'Registration failed. Please check your information.'
    );
  });

  it('handles a thrown ApiError with detail, message and non_field_errors as a joined general error', async () => {
    mockRegister.mockRejectedValueOnce(
      new ApiError('boom', 400, {
        detail: 'Detail msg',
        message: 'Message msg',
        non_field_errors: ['First.', 'Second.'],
      })
    );
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setGeneralError).toHaveBeenCalledWith('Detail msg Message msg First. Second.');
    expect(ctx.setServerErrors).not.toHaveBeenCalled();
  });
});
