import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { getImageDimensions } from '@profile/utils/image/imageUtils';

describe('imageUtils', () => {
  let originalURL;

  let originalImage;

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

  describe('getImageDimensions', () => {
    beforeEach(() => {
      originalImage = global.Image;
    });

    afterEach(() => {
      global.Image = originalImage;
    });

    it('should load image and return dimensions', async () => {
      class MockImage {
        constructor() {
          this.onload = null;
          this.onerror = null;
          this.width = 0;
          this.height = 0;
        }
        set src(value) {
          // Simulate async image load
          setTimeout(() => {
            this.width = 800;
            this.height = 600;
            this.onload?.();
          }, 0);
        }
      }
      global.Image = MockImage;

      const result = await getImageDimensions('http://example.com/image.jpg');

      expect(result).toEqual({ width: 800, height: 600 });
    });

    it('should reject on image load error', async () => {
      class MockImage {
        constructor() {
          this.onload = null;
          this.onerror = null;
        }
        set src(value) {
          setTimeout(() => {
            this.onerror?.(new Error('Load failed'));
          }, 0);
        }
      }
      global.Image = MockImage;

      await expect(getImageDimensions('http://example.com/bad-image.jpg')).rejects.toThrow();
    });
  });
});
