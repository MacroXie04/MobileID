import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockApiRequest } = vi.hoisted(() => ({
  mockApiRequest: vi.fn(),
}));
vi.mock('@shared/api/services/client', () => ({
  apiRequest: (...args: unknown[]) => mockApiRequest(...args),
}));

// Import after the mock is registered.
import { getUserProfile, updateUserProfile } from '@profile/api/profileApi';

describe('profile API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getUserProfile', () => {
    it('requests the profile endpoint with just the path', async () => {
      const profile = { success: true, data: { name: 'Test User' } };
      mockApiRequest.mockResolvedValueOnce(profile);

      const result = await getUserProfile();

      expect(mockApiRequest).toHaveBeenCalledWith('/authn/profile/');
      expect(result).toEqual(profile);
    });

    it('propagates rejection', async () => {
      const err = new Error('boom');
      mockApiRequest.mockRejectedValueOnce(err);

      await expect(getUserProfile()).rejects.toThrow('boom');
    });
  });

  describe('updateUserProfile', () => {
    it('PUTs the payload to the profile endpoint', async () => {
      const payload = { name: 'New Name' } as any;
      const response = { success: true, data: { name: 'New Name' } };
      mockApiRequest.mockResolvedValueOnce(response);

      const result = await updateUserProfile(payload);

      expect(mockApiRequest).toHaveBeenCalledWith('/authn/profile/', {
        method: 'PUT',
        body: payload,
      });
      expect(result).toEqual(response);
    });

    it('propagates rejection', async () => {
      mockApiRequest.mockRejectedValueOnce(new Error('update failed'));

      await expect(updateUserProfile({ name: 'x' } as any)).rejects.toThrow('update failed');
    });
  });
});
