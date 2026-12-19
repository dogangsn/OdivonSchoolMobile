// OTOMATIK KOPYA: OdivonSchool/src/app/models/user.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import { canPlayGames } from './user';

describe('canPlayGames', () => {
  it('lets guests, teachers and sınıf 1-4 students play', () => {
    expect(canPlayGames(null)).toBeTrue();
    expect(canPlayGames({ role: 'teacher', grade: null, gradeLevel: 'ortaokul' })).toBeTrue();
    expect(canPlayGames({ role: 'student', grade: 4, gradeLevel: 'ilkokul' })).toBeTrue();
    expect(canPlayGames({ role: 'student', grade: null, gradeLevel: 'ilkokul' })).toBeTrue();
  });

  it('keeps older students out', () => {
    expect(canPlayGames({ role: 'student', grade: 5, gradeLevel: 'ortaokul' })).toBeTrue();
    expect(canPlayGames({ role: 'student', grade: 8, gradeLevel: 'ortaokul' })).toBeTrue();
    expect(canPlayGames({ role: 'student', grade: 9, gradeLevel: 'lise' })).toBeFalse();
    expect(canPlayGames({ role: 'user', grade: 10, gradeLevel: 'lise' })).toBeFalse();
    expect(canPlayGames({ role: 'student', grade: null, gradeLevel: 'kpss' })).toBeFalse();
  });
});
