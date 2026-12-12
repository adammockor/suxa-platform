import { NextRequest } from 'next/server';
import { expect, test, vi } from 'vitest';
import { createServerClient } from '@supabase/ssr';
import { GET } from '@/app/auth/callback/route';
import { middleware } from '@/middleware';
import { supabase } from './clients';

const origin = 'https://members.example.invalid';

test.each([
  ['signin', '/'],
  ['signup', '/registration']
])(
  'exchanges the %s code and returns a same-origin redirect',
  async (source, path) => {
    const request = new NextRequest(
      origin + '/auth/callback?source=' + source + '&code=sample'
    );
    supabase.auth.exchangeCodeForSession.mockResolvedValue({ error: null });

    const response = await GET(request);

    expect(
      supabase.auth.exchangeCodeForSession
    ).toHaveBeenCalledExactlyOnceWith('sample');
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(origin + path);
  }
);

test.each([
  ['', '/'],
  ['?source=signup', '/registration']
])('skips exchange without a code (%s)', async (query, path) => {
  const response = await GET(
    new NextRequest(origin + '/auth/callback' + query)
  );

  expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();
  expect(response.status).toBe(307);
  expect(response.headers.get('location')).toBe(origin + path);
});

test('middleware verifies the user and lets pages decide access', async () => {
  supabase.auth.getUser.mockResolvedValue({ data: { user: null } });

  const response = await middleware(new NextRequest(origin + '/profile'));

  expect(supabase.auth.getUser).toHaveBeenCalledOnce();
  expect(response.headers.get('x-middleware-next')).toBe('1');
  expect(response.headers.has('location')).toBe(false);
});

test.each(['middleware', 'callback'])(
  '%s propagates refreshed cookies and cache headers',
  async (route) => {
    const request = new NextRequest(
      origin +
        (route === 'middleware' ? '/profile' : '/auth/callback?code=sample'),
      {
        headers: { cookie: 'session=old; theme=dark' }
      }
    );
    const refresh = async () => {
      const options = vi.mocked(createServerClient).mock.calls[0][2];
      expect(await options.cookies.getAll()).toContainEqual({
        name: 'session',
        value: 'old'
      });
      await options.cookies.setAll!(
        [
          {
            name: 'session',
            value: 'fresh',
            options: { path: '/', secure: true }
          },
          { name: 'stale', value: '', options: { path: '/', maxAge: 0 } }
        ],
        { 'Cache-Control': 'private, no-store', Pragma: 'no-cache' }
      );
      return { data: { user: { id: 'user-42' } }, error: null };
    };
    supabase.auth.getUser.mockImplementation(refresh);
    supabase.auth.exchangeCodeForSession.mockImplementation(refresh);
    const response =
      route === 'middleware' ? await middleware(request) : await GET(request);
    expect(response.cookies.get('session')).toMatchObject({
      value: 'fresh',
      secure: true
    });
    expect(response.cookies.get('stale')?.maxAge).toBe(0);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(response.headers.get('pragma')).toBe('no-cache');
    if (route === 'middleware') {
      const forwarded = response.headers.get('x-middleware-request-cookie');
      expect(forwarded).toContain('session=fresh');
      expect(forwarded).toContain('theme=dark');
    } else expect(response.headers.get('location')).toBe(origin + '/');
  }
);
