// OTOMATIK KOPYA: OdivonSchool/src/app/core/student-accounts.spec.ts
// Elle düzenlemeyin; web reposunda değiştirip "npm run sync-shared" çalıştırın.
import {
  isStudentAccountEmail,
  loginIdToEmail,
  makePassword,
  makeUsername,
  parseNameList,
  usernameBase,
  cleanDetails,
  parseBirthDate,
  parseGender,
  parseStudentTable,
  whatsappNumber,
  credentialsMessage,
} from './student-accounts';

function seq(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe('student accounts', () => {
  it('folds Turkish letters into a username base', () => {
    expect(usernameBase('Ayşe Nur Yılmaz')).toBe('ayse');
    expect(usernameBase('ÇAĞRI Öztürk')).toBe('cagri');
    expect(usernameBase('İlkay')).toBe('ilkay');
    expect(usernameBase('Ümit')).toBe('umit');
    expect(usernameBase('  ')).toBe('ogrenci');
  });

  it('adds a 4-character suffix without look-alike characters', () => {
    const u = makeUsername('Şule', seq(0, 0.5, 0.99, 0.2));
    expect(u).toMatch(/^sule\.[a-z2-9]{4}$/);
    for (let i = 0; i < 50; i++) {
      expect(makeUsername('x').split('.')[1]).not.toMatch(/[01ilo]/);
    }
  });

  it('makes easy passwords of at least 6 characters', () => {
    for (let i = 0; i < 50; i++) {
      const p = makePassword();
      expect(p.length).toBeGreaterThanOrEqual(6);
      expect(p).toMatch(/^[a-z]+\d{2}$/);
    }
  });

  it('maps usernames to the student domain and keeps real e-mails', () => {
    expect(loginIdToEmail(' Ayse.K7M2 ')).toBe('ayse.k7m2@ogrenci.odivonschool.firebaseapp.com');
    expect(loginIdToEmail('veli@example.com')).toBe('veli@example.com');
    expect(isStudentAccountEmail('ayse.k7m2@ogrenci.odivonschool.firebaseapp.com')).toBeTrue();
    expect(isStudentAccountEmail('veli@example.com')).toBeFalse();
  });

  it('parses a pasted name list', () => {
    expect(parseNameList('Ayşe  Yılmaz\n\nCan Demir\r\nayşe yılmaz\n  Elif ')).toEqual([
      'Ayşe Yılmaz',
      'Can Demir',
      'Elif',
    ]);
  });

  it('parses a pasted student table with details', () => {
    const rows = parseStudentTable(
      'Ad Soyad\tNo\tCinsiyet\tDoğum\tVeli\tTelefon\n' +
        'ayşe nur YILMAZ\t12\tK\t05.09.2016\tfatma yılmaz\t5321234567\n' +
        '7;Can Demir;Erkek;2016-01-31;;\n' +
        'Elif Kaya\n'
    );
    expect(rows.length).toBe(3);
    expect(rows[0]).toEqual({
      name: 'Ayşe Nur Yılmaz',
      details: {
        firstName: 'Ayşe Nur',
        lastName: 'Yılmaz',
        studentNo: '12',
        gender: 'kiz',
        birthDate: '2016-09-05',
        parentName: 'Fatma Yılmaz',
        parentPhone: '0532 123 45 67',
      },
    });
    expect(rows[1].details).toEqual({ firstName: 'Can', lastName: 'Demir', studentNo: '7', gender: 'erkek', birthDate: '2016-01-31' });
    expect(rows[2]).toEqual({ name: 'Elif Kaya', details: { firstName: 'Elif', lastName: 'Kaya' } });
  });

  it('cleans details and rejects bad dates', () => {
    expect(parseBirthDate('31.13.2016')).toBe('');
    expect(parseGender('kız')).toBe('kiz');
    expect(cleanDetails({ firstName: ' ', studentNo: '' })).toBeUndefined();
  });

  it('keeps two students with the same name when their rows differ', () => {
    const rows = parseStudentTable('Ayşe Yılmaz\t12\nAyşe Yılmaz\t31\nAyşe Yılmaz\t12\n');
    expect(rows.map((r) => r.details?.studentNo)).toEqual(['12', '31']);
  });

  it('builds WhatsApp numbers and messages', () => {
    expect(whatsappNumber('0532 123 45 67')).toBe('905321234567');
    expect(whatsappNumber('5321234567')).toBe('905321234567');
    expect(whatsappNumber('0212 123 45 67')).toBe('');
    expect(whatsappNumber('123')).toBe('');
    const m = credentialsMessage({ site: 's.com', studentName: 'Ayşe', username: 'ayse.k7m2', password: 'kedi47' });
    expect(m).toContain('Kullanıcı adı: ayse.k7m2');
    expect(m).toContain('Şifre: kedi47');
  });
});
