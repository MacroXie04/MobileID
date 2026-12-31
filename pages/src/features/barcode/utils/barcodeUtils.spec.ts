import { describe, expect, it } from 'vitest';
import {
  getBarcodeDisplayTitle,
  getBarcodeDisplayId,
  getBarcodeTypeLabel,
  getProfileLabel,
  getProfileTooltip,
  getAssociationStatusText,
} from '@barcode/utils/barcodeUtils';

describe('barcodeUtils', () => {
  describe('getBarcodeDisplayTitle', () => {
    it('maps DynamicBarcode to "Dynamic Barcode"', () => {
      expect(getBarcodeDisplayTitle('DynamicBarcode')).toBe('Dynamic Barcode');
    });

    it('maps Others to "Barcode"', () => {
      expect(getBarcodeDisplayTitle('Others')).toBe('Barcode');
    });

    it('falls back to "Barcode" for unknown types', () => {
      expect(getBarcodeDisplayTitle('SomethingElse')).toBe('Barcode');
    });
  });

  describe('getBarcodeDisplayId', () => {
    it('formats a DynamicBarcode with masked digits and last 4', () => {
      expect(
        getBarcodeDisplayId({ barcode_type: 'DynamicBarcode', barcode: '1234567896789' })
      ).toBe('Dynamic •••• 6789');
    });

    it('formats an Others barcode with the "ending with" phrasing', () => {
      expect(getBarcodeDisplayId({ barcode_type: 'Others', barcode: '1234567896789' })).toBe(
        'Barcode ending with 6789'
      );
    });

    it('falls back to masked digits and last 4 for unknown types', () => {
      expect(getBarcodeDisplayId({ barcode_type: 'Mystery', barcode: '1234567896789' })).toBe(
        '•••• 6789'
      );
    });
  });

  describe('getBarcodeTypeLabel', () => {
    it('returns "Dynamic" for DynamicBarcode', () => {
      expect(getBarcodeTypeLabel('DynamicBarcode')).toBe('Dynamic');
    });

    it('returns "Static" for any other type', () => {
      expect(getBarcodeTypeLabel('Others')).toBe('Static');
      expect(getBarcodeTypeLabel('whatever')).toBe('Static');
    });
  });

  describe('getProfileLabel', () => {
    it('returns "Profile" when there is no profile_info', () => {
      expect(getProfileLabel({})).toBe('Profile');
    });

    it('returns the name when present and not longer than 15 chars', () => {
      expect(getProfileLabel({ profile_info: { name: 'Alice' } })).toBe('Alice');
    });

    it('returns "ID: <last4>" for a long name with a long numeric information_id', () => {
      expect(
        getProfileLabel({
          profile_info: {
            name: 'A very very long name indeed',
            information_id: '123456789012',
          },
        })
      ).toBe('ID: 9012');
    });

    it('returns the full id for a long name with a short or lettered information_id', () => {
      // Short numeric id (<= 8 chars) -> full id.
      expect(
        getProfileLabel({
          profile_info: {
            name: 'A very very long name indeed',
            information_id: '12345',
          },
        })
      ).toBe('ID: 12345');

      // Lettered id (fails the numeric regex) -> full id even when long.
      expect(
        getProfileLabel({
          profile_info: {
            name: 'A very very long name indeed',
            information_id: 'ABC123456789',
          },
        })
      ).toBe('ID: ABC123456789');
    });

    it('returns "Profile+" when no name/id but an avatar is present', () => {
      expect(getProfileLabel({ profile_info: { has_avatar: true } })).toBe('Profile+');
    });

    it('returns "Profile" when there is no name, id, or avatar', () => {
      expect(getProfileLabel({ profile_info: {} })).toBe('Profile');
      expect(getProfileLabel({ profile_info: { has_avatar: false } })).toBe('Profile');
    });
  });

  describe('getProfileTooltip', () => {
    it('returns "Profile attached" when there is no profile_info', () => {
      expect(getProfileTooltip({})).toBe('Profile attached');
    });

    it('assembles Name / ID / avatar lines joined by newlines', () => {
      expect(
        getProfileTooltip({
          profile_info: { name: 'Alice', information_id: 'X1', has_avatar: true },
        })
      ).toBe('Name: Alice\nID: X1\nHas avatar image');
    });

    it('includes only the parts that are present', () => {
      expect(getProfileTooltip({ profile_info: { name: 'Alice' } })).toBe('Name: Alice');
      expect(getProfileTooltip({ profile_info: { information_id: 'X1' } })).toBe('ID: X1');
      expect(getProfileTooltip({ profile_info: { has_avatar: true } })).toBe('Has avatar image');
    });

    it('falls back to "Profile attached" when profile_info has no usable parts', () => {
      expect(getProfileTooltip({ profile_info: {} })).toBe('Profile attached');
    });
  });

  describe('getAssociationStatusText', () => {
    it('returns the active text when associated', () => {
      expect(getAssociationStatusText(true)).toBe('Active - Profile associated with barcode');
    });

    it('returns the inactive text when not associated', () => {
      expect(getAssociationStatusText(false)).toBe('Inactive - No profile association');
    });
  });
});
