// OTOMATIK KOPYA: OdivonSchool/src/app/core/grade-promotion.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  levelChangeMessage,
  needsPromotion,
  promotedClassName,
  promotionChoices,
  promotionUpdate,
  schoolYearOf,
} from './grade-promotion';

const at = (s: string) => new Date(s).getTime();

describe('grade-promotion', () => {
  it('ders yılı 1 Temmuz’da değişir', () => {
    expect(schoolYearOf(at('2026-06-30T12:00:00'))).toBe(2025);
    expect(schoolYearOf(at('2026-07-01T12:00:00'))).toBe(2026);
    expect(schoolYearOf(at('2027-03-10T12:00:00'))).toBe(2026);
  });

  it('yalnızca önceki yıldan kalan öğrenci sınıfında sorar', () => {
    const now = at('2026-09-15T10:00:00');
    expect(needsPromotion({ role: 'student', grade: 5, createdAt: at('2026-03-01'), gradeYear: 2025 }, now)).toBeTrue();
    expect(needsPromotion({ role: 'student', grade: 5, createdAt: at('2026-03-01'), gradeYear: 2026 }, now)).toBeFalse();
    // Eski hesap: gradeYear yok, kayıt yılı kullanılır.
    expect(needsPromotion({ role: 'user', grade: 3, createdAt: at('2026-02-01') }, now)).toBeTrue();
    expect(needsPromotion({ role: 'student', grade: 3, createdAt: at('2026-08-01') }, now)).toBeFalse();
    expect(needsPromotion({ role: 'teacher', grade: 3, createdAt: at('2025-01-01') }, now)).toBeFalse();
    expect(needsPromotion({ role: 'student', grade: null, gradeLevel: 'kpss', createdAt: at('2025-01-01') }, now)).toBeFalse();
  });

  it('bir üst sınıfı önerir, tekrarı da seçtirir', () => {
    const now = at('2026-09-15');
    const c = promotionChoices({ role: 'student', grade: 4, createdAt: 0, gradeYear: 2025 }, now);
    expect(c.map((x) => x.grade)).toEqual([5, 4]);
    expect(c[0].primary).toBeTrue();
    expect(c[0].gradeLevel).toBe('ortaokul');
  });

  it('iki yıl boşluk olursa iki sınıf atlatmayı da sunar', () => {
    const c = promotionChoices({ role: 'student', grade: 6, createdAt: 0, gradeYear: 2024 }, at('2026-10-01'));
    expect(c.map((x) => x.grade)).toEqual([8, 7, 6]);
  });

  it('12. sınıf mezun olur', () => {
    const c = promotionChoices({ role: 'student', grade: 12, createdAt: 0, gradeYear: 2025 }, at('2026-09-01'));
    expect(c[0]).toEqual(jasmine.objectContaining({ grade: null, gradeLevel: 'kpss', primary: true }));
    expect(c[c.length - 1].grade).toBe(12);
  });

  it('Minik: 5-6 yaş 1. sınıfa, 4-5 yaş ana sınıfına geçer', () => {
    const now = at('2026-09-10');
    const big = { role: 'student' as const, grade: null, gradeLevel: 'okuloncesi' as const, preschoolAge: 5 as const, createdAt: 0, gradeYear: 2025 };
    expect(needsPromotion(big, now)).toBeTrue();
    expect(needsPromotion({ ...big, gradeYear: 2026 }, now)).toBeFalse();
    const c = promotionChoices(big, now);
    expect(c[0]).toEqual(jasmine.objectContaining({ grade: 1, gradeLevel: 'ilkokul', preschoolAge: null, primary: true }));
    expect(promotionUpdate(c[0], now)).toEqual({ grade: 1, gradeLevel: 'ilkokul', gradeYear: 2026, preschoolAge: null });
    const small = promotionChoices({ ...big, preschoolAge: 4 }, now);
    expect(small[0]).toEqual(jasmine.objectContaining({ gradeLevel: 'okuloncesi', preschoolAge: 5 }));
    expect(levelChangeMessage(0, 1)).toContain('İlkokul');
  });

  it('cevap güncel ders yılını yazar', () => {
    const u = promotionUpdate({ label: '', grade: 9, gradeLevel: 'lise' }, at('2026-08-20'));
    expect(u).toEqual({ grade: 9, gradeLevel: 'lise', gradeYear: 2026 });
  });

  it('kademe geçişinde mesaj verir', () => {
    expect(levelChangeMessage(4, 5)).toContain('Ortaokul');
    expect(levelChangeMessage(8, 9)).toContain('Lise');
    expect(levelChangeMessage(7, 8)).toContain('LGS');
    expect(levelChangeMessage(2, 3)).toBeNull();
  });

  it('sınıf adındaki sınıf numarasını artırır', () => {
    expect(promotedClassName('5-A', 5, 6)).toBe('6-A');
    expect(promotedClassName('5. Sınıf B', 5, 6)).toBe('6. Sınıf B');
    expect(promotedClassName('Matematik Kulübü', 5, 6)).toBe('Matematik Kulübü');
    expect(promotedClassName('15-A', 5, 6)).toBe('15-A');
    expect(promotedClassName('10/C', 10, 11)).toBe('11/C');
  });
});
