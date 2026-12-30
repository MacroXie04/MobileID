import { describe, expect, it } from 'vitest';
import { useBarcodesListLogic } from '@dashboard/composables/facades/useBarcodesListLogic';
import type { Barcode } from '@barcode';

const logic = useBarcodesListLogic();

describe('useBarcodesListLogic', () => {
  describe('getProfileLabel', () => {
    it('returns "Profile" when there is no profile_info', () => {
      expect(logic.getProfileLabel({ barcode: '1', barcode_type: 'Others' } as Barcode)).toBe(
        'Profile'
      );
    });

    it('returns the name when present and not longer than 15 chars', () => {
      const barcode = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: { name: 'Alice' },
      } as Barcode;
      expect(logic.getProfileLabel(barcode)).toBe('Alice');
    });

    it('returns "ID: <last4>" for a long name with a long numeric information_id', () => {
      const barcode = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: {
          name: 'A very very long name indeed',
          information_id: '123456789012',
        },
      } as Barcode;
      expect(logic.getProfileLabel(barcode)).toBe('ID: 9012');
    });

    it('returns the full id for a long name with a short or lettered information_id', () => {
      const shortId = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: { name: 'A very very long name indeed', information_id: '12345' },
      } as Barcode;
      expect(logic.getProfileLabel(shortId)).toBe('ID: 12345');

      const letteredId = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: {
          name: 'A very very long name indeed',
          information_id: 'ABC123456789',
        },
      } as Barcode;
      expect(logic.getProfileLabel(letteredId)).toBe('ID: ABC123456789');
    });

    it('returns "Profile+" when no name/id but an avatar is present', () => {
      const barcode = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: { has_avatar: true },
      } as Barcode;
      expect(logic.getProfileLabel(barcode)).toBe('Profile+');
    });

    it('returns "Profile" when there is no name, id, or avatar', () => {
      const barcode = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: {},
      } as Barcode;
      expect(logic.getProfileLabel(barcode)).toBe('Profile');
    });
  });

  describe('getProfileTooltip', () => {
    it('returns "Profile attached" when there is no profile_info', () => {
      expect(logic.getProfileTooltip({ barcode: '1', barcode_type: 'Others' } as Barcode)).toBe(
        'Profile attached'
      );
    });

    it('assembles Name / ID / avatar lines joined by newlines', () => {
      const barcode = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: { name: 'Alice', information_id: 'X1', has_avatar: true },
      } as Barcode;
      expect(logic.getProfileTooltip(barcode)).toBe('Name: Alice\nID: X1\nHas avatar image');
    });

    it('includes only the parts that are present', () => {
      const nameOnly = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: { name: 'Alice' },
      } as Barcode;
      expect(logic.getProfileTooltip(nameOnly)).toBe('Name: Alice');
    });

    it('falls back to "Profile attached" when profile_info has no usable parts', () => {
      const barcode = {
        barcode: '1',
        barcode_type: 'Others',
        profile_info: {},
      } as Barcode;
      expect(logic.getProfileTooltip(barcode)).toBe('Profile attached');
    });
  });

  describe('formatRelativeTime', () => {
    const isoAgo = (ms: number) => new Date(Date.now() - ms).toISOString();
    const MIN = 60 * 1000;
    const HOUR = 60 * MIN;
    const DAY = 24 * HOUR;

    it('returns "Just now" for a timestamp under a minute old', () => {
      expect(logic.formatRelativeTime(isoAgo(30 * 1000))).toBe('Just now');
    });

    it('returns singular minutes at 1 minute and plural beyond', () => {
      // Add a small buffer so floor lands exactly on the intended bucket.
      expect(logic.formatRelativeTime(isoAgo(1 * MIN + 5000))).toBe('1 min ago');
      expect(logic.formatRelativeTime(isoAgo(2 * MIN + 5000))).toBe('2 mins ago');
    });

    it('returns singular hours at 1 hour and plural beyond', () => {
      expect(logic.formatRelativeTime(isoAgo(1 * HOUR + 5000))).toBe('1 hour ago');
      expect(logic.formatRelativeTime(isoAgo(2 * HOUR + 5000))).toBe('2 hours ago');
    });

    it('returns singular days at 1 day and plural beyond', () => {
      expect(logic.formatRelativeTime(isoAgo(1 * DAY + 5000))).toBe('1 day ago');
      expect(logic.formatRelativeTime(isoAgo(2 * DAY + 5000))).toBe('2 days ago');
    });

    it('returns a locale date string (not a relative phrase) at 7 days or more', () => {
      const result = logic.formatRelativeTime(isoAgo(8 * DAY));
      expect(result).not.toBe('Just now');
      expect(result).not.toMatch(/ago$/);
      // Loose check that it looks like a date (contains digits and a separator),
      // without hardcoding a specific locale format.
      expect(result).toMatch(/\d/);
      expect(result).toMatch(/[/.\-]/);
    });
  });
});
