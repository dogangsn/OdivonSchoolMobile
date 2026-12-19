import type { AppUser } from '@/shared/models/user';
import { isStudent } from '@/shared/models/user';

/**
 * Uygulamadaki bölümler. `native: false` olanlar şimdilik web sitesinin ilgili
 * sayfasını uygulama içi WebView'da açar (plan: hibrit başlangıç); her biri
 * native ekranı yazıldıkça `native: true` olur ve kendi rotasına geçer.
 */
export type SectionGroup = 'calis' | 'oyna' | 'ogretmen' | 'veli';

export interface Section {
  id: string;
  title: string;
  description: string;
  /** school.odivon.com üzerindeki yol. */
  webPath: string;
  group: SectionGroup;
  /** Plan fazı: native ekranın yazılacağı faz. */
  phase: 1 | 2 | 3 | 4;
  native: boolean;
}

export const SECTIONS: Section[] = [
  { id: 'soru-coz', title: 'Soru çöz', description: 'Konu seç, test çöz', webPath: '/soru-coz', group: 'calis', phase: 1, native: false },
  { id: 'tekrar', title: 'Akıllı tekrar', description: 'Zamanı gelen kartlar', webPath: '/tekrar', group: 'calis', phase: 1, native: false },
  { id: 'radar', title: 'Yanlış Radarı', description: 'Yanlışlarının kök nedeni', webPath: '/radar', group: 'calis', phase: 1, native: false },
  { id: 'program', title: 'Çalışma planı', description: 'Haftalık programın', webPath: '/program', group: 'calis', phase: 1, native: false },
  { id: 'deneme', title: 'Deneme Merkezi', description: 'LGS, TYT ve sınıf denemeleri', webPath: '/deneme', group: 'calis', phase: 2, native: false },
  { id: 'yazili', title: 'Okul Yazılısı', description: 'Yazılıya hazırlan', webPath: '/yazili', group: 'calis', phase: 2, native: false },
  { id: 'lgs', title: 'LGS', description: 'Sınav simülasyonu', webPath: '/lgs', group: 'calis', phase: 2, native: false },
  { id: 'kpss', title: 'KPSS', description: 'Konu ağacı ve puan tahmini', webPath: '/kpss', group: 'calis', phase: 2, native: false },
  { id: 'kutuphane', title: 'Kütüphane', description: 'MEB ders kitapları', webPath: '/kutuphane', group: 'calis', phase: 2, native: false },
  { id: 'defter', title: 'Defter Notları', description: 'Konu özetleri', webPath: '/defter-notlari', group: 'calis', phase: 2, native: false },
  { id: 'okuma', title: 'Sesli Okuma', description: 'Okuma hızını ölç', webPath: '/okuma', group: 'calis', phase: 2, native: false },
  { id: 'oyunlar', title: 'Oyunlar', description: 'Hız Turu, Eşleştir ve daha fazlası', webPath: '/oyunlar', group: 'oyna', phase: 3, native: false },
  { id: 'macera', title: '3B Macera Adası', description: 'Kahramanınla görevler', webPath: '/oyunlar/macera-adasi', group: 'oyna', phase: 4, native: false },
  { id: 'duello', title: 'Düello', description: 'Arkadaşınla yarış', webPath: '/duello', group: 'oyna', phase: 2, native: false },
  { id: 'lig', title: 'Haftalık lig', description: 'Sıralaman', webPath: '/lig', group: 'oyna', phase: 2, native: false },
  { id: 'canlandirmalar', title: 'Canlandırmalar', description: '3B konu anlatımları', webPath: '/canlandirmalar', group: 'oyna', phase: 4, native: false },
  { id: 'simulasyonlar', title: 'Simülasyonlar', description: 'Deney yap, keşfet', webPath: '/simulasyonlar', group: 'oyna', phase: 4, native: false },
  { id: 'minik', title: 'Minik', description: 'Okul öncesi etkinlikler', webPath: '/minik', group: 'oyna', phase: 3, native: false },
  { id: 'ogretmen', title: 'Sınıflarım', description: 'Sınıf, ödev ve takip', webPath: '/ogretmen', group: 'ogretmen', phase: 3, native: false },
  { id: 'araclar', title: 'Sınıf araçları', description: 'Şans çarkı, sayaç, oturma planı', webPath: '/araclar', group: 'ogretmen', phase: 3, native: false },
  { id: 'evraklar', title: 'Evraklar', description: 'Yıllık plan ve belgeler', webPath: '/evraklar', group: 'ogretmen', phase: 3, native: false },
  { id: 'veli', title: 'Veli paneli', description: 'Çocuğunun gelişimi', webPath: '/veli', group: 'veli', phase: 3, native: false },
];

/** Kullanıcının rolüne göre gösterilecek bölüm grupları. */
export function groupsFor(user: Pick<AppUser, 'role'> | null): SectionGroup[] {
  if (!user) return ['calis', 'oyna'];
  if (user.role === 'teacher' || user.role === 'admin') return ['ogretmen', 'calis', 'oyna'];
  if (user.role === 'parent') return ['veli', 'calis'];
  return isStudent(user) ? ['calis', 'oyna'] : ['calis'];
}

export function sectionsIn(group: SectionGroup): Section[] {
  return SECTIONS.filter((s) => s.group === group);
}

export const GROUP_TITLES: Record<SectionGroup, string> = {
  calis: 'Çalış',
  oyna: 'Oyna ve keşfet',
  ogretmen: 'Öğretmen',
  veli: 'Veli',
};
