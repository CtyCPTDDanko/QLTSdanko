import { describe, it, expect, beforeEach } from 'vitest';
import api, { resolveFileUrl, apiUrlWithToken } from '../lib/api';

const rejected = (api.interceptors.response as any).handlers[0].rejected as (e: any) => Promise<any>;

describe('api interceptor', () => {
  beforeEach(() => {
    localStorage.setItem('token', 'tok');
    window.history.pushState({}, '', '/login');
  });

  it('does not log out or redirect when the login request itself returns 401', async () => {
    const hrefBefore = window.location.href;
    const err = { config: { url: '/auth/login' }, response: { status: 401, data: { message: 'Sai mật khẩu' } } };
    await expect(rejected(err)).rejects.toBe(err);
    expect(localStorage.getItem('token')).toBe('tok');
    expect(window.location.href).toBe(hrefBefore);
  });

  it('clears the session on 401 from other APIs', async () => {
    const err = { config: { url: '/assets' }, response: { status: 401, data: {} } };
    await expect(rejected(err)).rejects.toBe(err);
    expect(localStorage.getItem('token')).toBeNull();
  });
});

describe('file url helpers', () => {
  it('prefixes backend origin for /uploads paths', () => {
    api.defaults.baseURL = 'https://backend.example.com/api';
    expect(resolveFileUrl('/uploads/a.pdf')).toBe('https://backend.example.com/uploads/a.pdf');
    expect(resolveFileUrl('https://cdn.example.com/a.pdf')).toBe('https://cdn.example.com/a.pdf');
    localStorage.setItem('token', 'a b');
    expect(apiUrlWithToken('/handover/1/pdf')).toBe('https://backend.example.com/api/handover/1/pdf?token=a%20b');
    api.defaults.baseURL = '/api';
  });
});
