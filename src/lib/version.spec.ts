import { versionFrom } from './version';

describe('versionFrom', () => {
  it('derleme numarası ve commit varsa etikete ekler', () => {
    const v = versionFrom({ version: '0.4.0', extra: { buildNumber: 12, commit: 'abc1234' } });
    expect(v).toEqual({ version: '0.4.0', build: '12', commit: 'abc1234', label: 'Sürüm 0.4.0 (12)' });
  });

  it('geliştirmede "dev" yazar', () => {
    expect(versionFrom({ version: '0.4.0' }).label).toBe('Sürüm 0.4.0 (dev)');
    expect(versionFrom(null).version).toBe('0.0.0');
  });
});
