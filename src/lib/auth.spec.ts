jest.mock('./firebase', () => ({ auth: {}, db: {} }));
import { loginErrorMessage } from './auth';

describe('loginErrorMessage', () => {
  it('maps wrong password and unknown user to the same message', () => {
    expect(loginErrorMessage({ code: 'auth/invalid-credential' })).toBe(
      loginErrorMessage({ code: 'auth/user-not-found' })
    );
  });
  it('explains offline errors', () => {
    expect(loginErrorMessage({ code: 'auth/network-request-failed' })).toContain('İnternet');
  });
  it('falls back for anything else', () => {
    expect(loginErrorMessage(new Error('x'))).toContain('tekrar');
  });
});
