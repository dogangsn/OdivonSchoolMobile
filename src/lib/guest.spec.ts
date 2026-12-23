import { isMemberOnly, istanbulDay, quotaOf } from './guest';

describe('misafir', () => {
  it('oyunlar, düello ve kişisel ekranlar üyelik ister', () => {
    for (const r of [
      'oyunlar/index',
      'oyun/hiz/[id]',
      '/duello',
      'duello/[code]',
      'arkadaslar',
      'deneme/index',
      'hesap/avatar',
      'tekrar',
      'radar',
      'bildirimler',
      'ogretmen/rubrikler',
      'minik/index',
      'sinav/[exam]/[paper]',
      'defter/notlarim/[id]',
    ]) {
      expect(isMemberOnly(r)).toBe(true);
    }
  });
  it('konu testleri, notlar, kütüphane, okuma ve araçlar açık', () => {
    for (const r of [
      'test/index',
      'test/[id]',
      'defter/index',
      'kutuphane/index',
      'kutuphane/[bookId]',
      'okuma/index',
      'okuma-kurdu',
      'arac/zar',
      'simulasyonlar',
      'lgs',
      'puan-hesaplama',
      'web',
      '(tabs)',
      'evraklar',
    ]) {
      expect(isMemberOnly(r)).toBe(false);
    }
  });
  it('hak sayımı', () => {
    expect(quotaOf(2)).toEqual({ used: 2, remaining: 3, limit: 5 });
    expect(quotaOf(9).remaining).toBe(0);
  });
  it('İstanbul günü 21:00 UTC sonrası ertesi gündür', () => {
    expect(istanbulDay(Date.UTC(2026, 11, 20, 20, 59))).toBe('2026-12-20');
    expect(istanbulDay(Date.UTC(2026, 11, 20, 21, 1))).toBe('2026-12-21');
  });
});
