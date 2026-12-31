import { describe, expect, it } from 'vitest';
import { DASHBOARD_TABS, DASHBOARD_TAB_IDS } from '@dashboard/views/tabs/dashboardTabs';

describe('dashboardTabs', () => {
  it('exposes exactly six tabs', () => {
    expect(DASHBOARD_TABS).toHaveLength(6);
  });

  it('keeps the canonical tab id order', () => {
    expect(DASHBOARD_TABS.map((tab) => tab.id)).toEqual([
      'Overview',
      'Profile',
      'Camera',
      'Barcodes',
      'Devices',
      'Add',
    ]);
  });

  it('gives every tab a non-empty label and icon', () => {
    for (const tab of DASHBOARD_TABS) {
      expect(tab.label.length).toBeGreaterThan(0);
      expect(tab.icon.length).toBeGreaterThan(0);
    }
  });

  it('maps the Camera tab to the scanner-detection label and sensors icon', () => {
    const camera = DASHBOARD_TABS.find((tab) => tab.id === 'Camera');
    expect(camera?.label).toBe('Scanner Detection');
    expect(camera?.icon).toBe('sensors');
  });

  it('derives DASHBOARD_TAB_IDS from the tab ids in order', () => {
    expect(DASHBOARD_TAB_IDS).toEqual(DASHBOARD_TABS.map((tab) => tab.id));
  });
});
