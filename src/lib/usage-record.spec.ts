import { nextUsage, USAGE_EVERY_MS } from './usage-record';

const device = { platform: 'android' as const, version: '0.31.0', build: 30, push: true };

describe('kullanım kaydı', () => {
  it('ilk açılışta ilk ve son açılış aynıdır', () => {
    expect(nextUsage(undefined, device, 1000)).toEqual({ ...device, firstAt: 1000, lastAt: 1000 });
  });
  it('6 saat dolmadan yeniden yazmaz', () => {
    const prev = { ...device, firstAt: 1, lastAt: 1000 };
    expect(nextUsage(prev, device, 1000 + USAGE_EVERY_MS - 1)).toBeNull();
    expect(nextUsage(prev, device, 1000 + USAGE_EVERY_MS)).toEqual({ ...device, firstAt: 1, lastAt: 1000 + USAGE_EVERY_MS });
  });
  it('sürüm ya da bildirim değişince hemen yazar, ilk açılışı korur', () => {
    const prev = { ...device, firstAt: 1, lastAt: 1000 };
    expect(nextUsage(prev, { ...device, version: '0.32.0' }, 2000)).toMatchObject({ version: '0.32.0', firstAt: 1, lastAt: 2000 });
    expect(nextUsage(prev, { ...device, push: false }, 2000)).toMatchObject({ push: false, firstAt: 1 });
  });
});
