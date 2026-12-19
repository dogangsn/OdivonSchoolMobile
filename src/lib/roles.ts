import type { AppUser } from '@/shared/models/user';

export type Panel = 'student' | 'teacher' | 'parent';

/** Hangi panelin açılacağı. 'user' eski öğrenci rolü; yönetici öğretmen panelini görür. */
export function panelFor(user: Pick<AppUser, 'role'> | null | undefined): Panel {
  switch (user?.role) {
    case 'teacher':
    case 'admin':
      return 'teacher';
    case 'parent':
      return 'parent';
    default:
      return 'student';
  }
}

export const HOME_TAB_TITLE: Record<Panel, string> = {
  student: 'Ana sayfa',
  teacher: 'Sınıflarım',
  parent: 'Çocuklarım',
};

export const LESSONS_TAB_TITLE: Record<Panel, string> = {
  student: 'Dersler',
  teacher: 'Sınıfım',
  parent: 'Dersler',
};
