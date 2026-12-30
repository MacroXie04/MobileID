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

  it('extracts field errors from a thrown ApiError, excluding detail/message/non_field_errors', async () => {
    mockRegister.mockRejectedValueOnce(
      new ApiError('boom', 400, {
        detail: 'General detail',
        non_field_errors: 'Single string',
        username: ['Taken'],
        password: ['Too weak'],
      })
    );
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setServerErrors).toHaveBeenCalledWith({
      username: ['Taken'],
      password: ['Too weak'],
    });
    expect(ctx.setGeneralError).toHaveBeenCalledWith('General detail Single string');
  });

  it('reads field errors from the nested errors key when present on an ApiError', async () => {
    mockRegister.mockRejectedValueOnce(
      new ApiError('boom', 400, {
        errors: { username: ['Nested taken'] },
      })
    );
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setServerErrors).toHaveBeenCalledWith({ username: ['Nested taken'] });
    expect(ctx.setGeneralError).not.toHaveBeenCalled();
  });

  it('falls back to a default general error for an ApiError with no usable data', async () => {
    mockRegister.mockRejectedValueOnce(new ApiError('boom', 500, undefined));
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setServerErrors).not.toHaveBeenCalled();
    expect(ctx.setGeneralError).toHaveBeenCalledWith('Registration failed. Please try again.');
  });

  it('parses a JSON message on a non-ApiError and uses its message field', async () => {
    mockRegister.mockRejectedValueOnce(new Error(JSON.stringify({ message: 'Parsed message' })));
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setGeneralError).toHaveBeenCalledWith('Parsed message');
  });

  it('parses a JSON message on a non-ApiError and uses its errors field', async () => {
    mockRegister.mockRejectedValueOnce(
      new Error(JSON.stringify({ errors: { username: ['JSON field error'] } }))
    );
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setServerErrors).toHaveBeenCalledWith({ username: ['JSON field error'] });
    expect(ctx.setGeneralError).not.toHaveBeenCalled();
  });

  it('treats a parsed JSON object without message/errors as server errors', async () => {
    mockRegister.mockRejectedValueOnce(
      new Error(JSON.stringify({ username: ['Bare object error'] }))
    );
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setServerErrors).toHaveBeenCalledWith({ username: ['Bare object error'] });
  });

  it('uses the raw error message for a non-JSON, non-ApiError failure', async () => {
    mockRegister.mockRejectedValueOnce(new Error('Plain network failure'));
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setGeneralError).toHaveBeenCalledWith('Plain network failure');
  });

  it('falls back to a network error message when a non-JSON failure has no message', async () => {
    mockRegister.mockRejectedValueOnce({});
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.setGeneralError).toHaveBeenCalledWith(
      'Network error. Please check your connection and try again.'
    );
  });

  it('resets loading in the finally block even when register throws', async () => {
    mockRegister.mockRejectedValueOnce(new Error('Plain failure'));
    const ctx = buildDeps();
    const { handleSubmit } = useRegisterSubmit(ctx.deps);

    await handleSubmit();

    expect(ctx.loading.value).toBe(false);
  });
});
