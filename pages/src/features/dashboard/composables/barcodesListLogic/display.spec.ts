import { describe, expect, it } from 'vitest';
import { useBarcodesListLogic } from '@dashboard/composables/facades/useBarcodesListLogic';
import type { Barcode } from '@barcode';

const logic = useBarcodesListLogic();

describe('useBarcodesListLogic', () => {
  describe('iconForType', () => {
    it('maps DynamicBarcode to "qr_code_2"', () => {
      expect(logic.iconForType('DynamicBarcode')).toBe('qr_code_2');
    });

    it('falls back to "barcode" for any other type', () => {
      expect(logic.iconForType('Others')).toBe('barcode');
      expect(logic.iconForType('whatever')).toBe('barcode');
    });
  });

  describe('getBarcodeDisplayTitle', () => {
    it('maps DynamicBarcode to "Dynamic Barcode"', () => {
      expect(logic.getBarcodeDisplayTitle('DynamicBarcode')).toBe('Dynamic Barcode');
    });

    it('maps Others to "Barcode"', () => {
      expect(logic.getBarcodeDisplayTitle('Others')).toBe('Barcode');
    });

    it('falls back to "Barcode" for unknown types', () => {
      expect(logic.getBarcodeDisplayTitle('SomethingElse')).toBe('Barcode');
    });
  });

  describe('getBarcodeTypeLabel', () => {
    it('returns "Dynamic" for DynamicBarcode', () => {
      expect(logic.getBarcodeTypeLabel('DynamicBarcode')).toBe('Dynamic');
    });

    it('returns "Static" for any other type', () => {
      expect(logic.getBarcodeTypeLabel('Others')).toBe('Static');
      expect(logic.getBarcodeTypeLabel('whatever')).toBe('Static');
    });
  });

  describe('getBarcodeDisplayId', () => {
    it('formats a DynamicBarcode with masked digits and last 4', () => {
      const barcode = {
        barcode_type: 'DynamicBarcode',
        barcode: '1234567896789',
      } as Barcode;
      expect(logic.getBarcodeDisplayId(barcode)).toBe('Dynamic •••• 6789');
    });

    it('formats an Others barcode with the "ending with" phrasing', () => {
      const barcode = { barcode_type: 'Others', barcode: '1234567896789' } as Barcode;
      expect(logic.getBarcodeDisplayId(barcode)).toBe('Barcode ending with 6789');
    });

    it('falls back to masked digits and last 4 for unknown types', () => {
      const barcode = { barcode_type: 'Mystery', barcode: '1234567896789' } as Barcode;
      expect(logic.getBarcodeDisplayId(barcode)).toBe('•••• 6789');
    });
  });
});
