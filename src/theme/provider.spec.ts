jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}) }));
import { resolveMode } from './provider';
import { pctColor, tint, dark, light } from './index';

describe('theme', () => {
  it('follows the system unless the user picked a mode', () => {
    expect(resolveMode('system', 'dark')).toBe('dark');
    expect(resolveMode('system', null)).toBe('light');
    expect(resolveMode('light', 'dark')).toBe('light');
    expect(resolveMode('dark', 'light')).toBe('dark');
  });
  it('colours success like the web', () => {
    const t = { mode: 'light' as const, c: light };
    expect(pctColor(t, 40)).toBe(light.danger);
    expect(pctColor(t, 60)).toBe(light.warning);
    expect(pctColor(t, 90)).toBe(light.success);
  });
  it('cycles icon tints', () => {
    const t = { mode: 'dark' as const, c: dark };
    expect(tint(t, 0)).toEqual(tint(t, 6));
  });
});
