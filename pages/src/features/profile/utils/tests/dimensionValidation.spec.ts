import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { validateImageDimensions } from '@profile/utils/image/imageUtils';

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

  describe('validateImageDimensions', () => {
    beforeEach(() => {
      originalImage = global.Image;

      // Default mock for 800x600 image
      class MockImage {
        constructor() {
          this.onload = null;
          this.onerror = null;
          this.width = 0;
          this.height = 0;
        }
        set src(value) {
          setTimeout(() => {
            this.width = 800;
            this.height = 600;
            this.onload?.();
          }, 0);
        }
      }
      global.Image = MockImage;
    });

    afterEach(() => {
      global.Image = originalImage;
    });

    it('should return success when no limits specified', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg');

      expect(result.success).toBe(true);
      expect(result.dimensions).toEqual({ width: 800, height: 600 });
    });

    it('should validate minWidth', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        minWidth: 1000,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('at least 1000px');
    });

    it('should pass minWidth when image is large enough', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        minWidth: 500,
      });

      expect(result.success).toBe(true);
    });

    it('should validate minHeight', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        minHeight: 700,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('at least 700px');
    });

    it('should pass minHeight when image is tall enough', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        minHeight: 400,
      });

      expect(result.success).toBe(true);
    });

    it('should validate maxWidth', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        maxWidth: 500,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('at most 500px');
    });

    it('should pass maxWidth when image is small enough', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        maxWidth: 1000,
      });

      expect(result.success).toBe(true);
    });

    it('should validate maxHeight', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        maxHeight: 400,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('at most 400px');
    });

    it('should pass maxHeight when image is short enough', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        maxHeight: 800,
      });

      expect(result.success).toBe(true);
    });

    it('should validate multiple constraints', async () => {
      const result = await validateImageDimensions('http://example.com/image.jpg', {
        minWidth: 100,
        minHeight: 100,
        maxWidth: 1000,
        maxHeight: 1000,
      });

      expect(result.success).toBe(true);
      expect(result.dimensions).toEqual({ width: 800, height: 600 });
    });

    it('should return error when image fails to load', async () => {
      class FailingImage {
        constructor() {
          this.onload = null;
          this.onerror = null;
        }
        set src(value) {
          setTimeout(() => {
            this.onerror?.(new Error('Failed'));
          }, 0);
        }
      }
      global.Image = FailingImage;

      const result = await validateImageDimensions('http://example.com/bad.jpg');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Failed to load image');
    });
  });
});
