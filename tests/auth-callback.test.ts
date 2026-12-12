import { NextRequest } from 'next/server';
import { expect, test } from 'vitest';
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

test('middleware checks the session and lets pages decide access', async () => {
  supabase.auth.getSession.mockResolvedValue({ data: { session: null } });

  const response = await middleware(new NextRequest(origin + '/profile'));

  expect(supabase.auth.getSession).toHaveBeenCalledOnce();
  expect(response.headers.get('x-middleware-next')).toBe('1');
  expect(response.headers.has('location')).toBe(false);
});
