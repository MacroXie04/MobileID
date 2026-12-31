import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { fileToBase64, createImageObjectURL } from '@profile/utils/image/imageUtils';

describe('imageUtils', () => {
  let originalURL;

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock URL
    originalURL = global.URL;
    global.URL = {
      createObjectURL: vi.fn(() => 'blob:mock-url-123'),
      revokeObjectURL: vi.fn(),
    };
  });

  afterEach(() => {
    global.URL = originalURL;
  });

  describe('fileToBase64', () => {
    it('should convert file to base64 with prefix removed (default)', async () => {
      const mockFile = new Blob(['test'], { type: 'image/jpeg' });
      const mockResult = 'data:image/jpeg;base64,dGVzdA==';

      // Create mock FileReader class
      class MockFileReader {
        constructor() {
          this.result = mockResult;
          this.onloadend = null;
          this.onerror = null;
        }
        readAsDataURL() {
          // Simulate async behavior
          setTimeout(() => this.onloadend?.(), 0);
        }
      }
      global.FileReader = MockFileReader;

      const result = await fileToBase64(mockFile);

      expect(result).toBe('dGVzdA=='); // Prefix removed
    });

    it('should keep prefix when removePrefix is false', async () => {
      const mockFile = new Blob(['test'], { type: 'image/jpeg' });
      const mockResult = 'data:image/jpeg;base64,dGVzdA==';

      class MockFileReader {
        constructor() {
          this.result = mockResult;
          this.onloadend = null;
          this.onerror = null;
        }
        readAsDataURL() {
          setTimeout(() => this.onloadend?.(), 0);
        }
      }
      global.FileReader = MockFileReader;

      const result = await fileToBase64(mockFile, false);

      expect(result).toBe('data:image/jpeg;base64,dGVzdA=='); // Prefix kept
    });

    it('should reject on FileReader error', async () => {
      const mockFile = new Blob(['test'], { type: 'image/jpeg' });
      const mockError = new Error('Read failed');

      class MockFileReader {
        constructor() {
          this.result = null;
          this.onloadend = null;
          this.onerror = null;
        }
        readAsDataURL() {
          setTimeout(() => this.onerror?.(mockError), 0);
        }
      }
      global.FileReader = MockFileReader;

      await expect(fileToBase64(mockFile)).rejects.toEqual(mockError);
    });
  });

  describe('createImageObjectURL', () => {
    it('should create object URL for file', () => {
      const file = new Blob(['test'], { type: 'image/jpeg' });

      const result = createImageObjectURL(file);

      expect(global.URL.createObjectURL).toHaveBeenCalledWith(file);
      expect(result).toBe('blob:mock-url-123');
    });

    it('should revoke previous URL if provided', () => {
      const file = new Blob(['test'], { type: 'image/jpeg' });
      const previousUrl = 'blob:old-url-456';

      createImageObjectURL(file, previousUrl);

      expect(global.URL.revokeObjectURL).toHaveBeenCalledWith(previousUrl);
      expect(global.URL.createObjectURL).toHaveBeenCalledWith(file);
    });

    it('should not revoke if previousUrl is null', () => {
      const file = new Blob(['test'], { type: 'image/jpeg' });

      createImageObjectURL(file, null);

      expect(global.URL.revokeObjectURL).not.toHaveBeenCalled();
    });

    it('should not revoke if previousUrl is undefined', () => {
      const file = new Blob(['test'], { type: 'image/jpeg' });

      createImageObjectURL(file);

      expect(global.URL.revokeObjectURL).not.toHaveBeenCalled();
    });
  });
});
