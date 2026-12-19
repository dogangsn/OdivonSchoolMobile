jest.mock('./firebase', () => ({ auth: { currentUser: null } }));
import { mobileLoginUrl, sessionUrl, webUrl } from './web-session';

describe('web-session', () => {
  it('builds page and login urls', () => {
    expect(webUrl('/deneme')).toBe('https://school.odivon.com/deneme');
    expect(webUrl('deneme')).toBe('https://school.odivon.com/deneme');
    expect(mobileLoginUrl('/ogretmen/sinif/a?x=1', 'a.b.c')).toBe(
      'https://school.odivon.com/mobil-giris?donus=%2Fogretmen%2Fsinif%2Fa%3Fx%3D1#t=a.b.c'
    );
  });
  it('opens the page directly when nobody is signed in', async () => {
    expect(await sessionUrl('/tekrar')).toBe('https://school.odivon.com/tekrar');
  });
});
