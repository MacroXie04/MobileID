import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { validateImageFile } from '@profile/utils/image/imageUtils';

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

  describe('validateImageFile', () => {
    it('should return success for valid JPEG file', () => {
      const file = {
        type: 'image/jpeg',
        size: 1024 * 1024, // 1MB
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(true);
    });

    it('should return success for valid PNG file', () => {
      const file = {
        type: 'image/png',
        size: 1024 * 1024,
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(true);
    });

    it('should return success for valid GIF file', () => {
      const file = {
        type: 'image/gif',
        size: 1024 * 1024,
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(true);
    });

    it('should return success for valid WebP file', () => {
      const file = {
        type: 'image/webp',
        size: 1024 * 1024,
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(true);
    });

    it('should return success for valid JPG file (alternate MIME)', () => {
      const file = {
        type: 'image/jpg',
        size: 1024 * 1024,
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(true);
    });

    it('should reject PDF files', () => {
      const file = {
        type: 'application/pdf',
        size: 1024 * 1024,
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(false);
      expect(result.error).toContain('JPG, PNG, GIF, or WebP');
    });

    it('should reject SVG files', () => {
      const file = {
        type: 'image/svg+xml',
        size: 1024,
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(false);
    });

    it('should reject BMP files', () => {
      const file = {
        type: 'image/bmp',
        size: 1024 * 1024,
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(false);
    });

    it('should reject files exceeding maxSizeMB (default 5MB)', () => {
      const file = {
        type: 'image/jpeg',
        size: 6 * 1024 * 1024, // 6MB
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(false);
      expect(result.error).toContain('5MB');
    });

    it('should accept files at exactly maxSizeMB', () => {
      const file = {
        type: 'image/jpeg',
        size: 5 * 1024 * 1024, // exactly 5MB
      };

      const result = validateImageFile(file);

      expect(result.success).toBe(true);
    });

    it('should return error for null file', () => {
      const result = validateImageFile(null);

      expect(result.success).toBe(false);
      expect(result.error).toBe('No file selected');
    });

    it('should return error for undefined file', () => {
      const result = validateImageFile(undefined);

      expect(result.success).toBe(false);
      expect(result.error).toBe('No file selected');
    });

    it('should use custom allowedTypes regex', () => {
      const file = {
        type: 'image/tiff',
        size: 1024 * 1024,
      };

      const result = validateImageFile(file, {
        allowedTypes: /^image\/tiff$/i,
      });

      expect(result.success).toBe(true);
    });

    it('should use custom maxSizeMB', () => {
      const file = {
        type: 'image/jpeg',
        size: 2 * 1024 * 1024, // 2MB
      };

      const result = validateImageFile(file, { maxSizeMB: 1 });

      expect(result.success).toBe(false);
      expect(result.error).toContain('1MB');
    });

    it('should accept larger files with increased maxSizeMB', () => {
      const file = {
        type: 'image/jpeg',
        size: 8 * 1024 * 1024, // 8MB
      };

      const result = validateImageFile(file, { maxSizeMB: 10 });

      expect(result.success).toBe(true);
    });
  });
});
