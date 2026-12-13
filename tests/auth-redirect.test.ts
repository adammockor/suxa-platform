import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { Auth } from '@supabase/auth-ui-react';
import SignIn from '@/app/signin/AuthUI';
import SignUp from '@/app/signup/AuthUI';

vi.mock('@/app/supabase-provider', () => ({ useSupabase: () => ({}) }));
vi.mock('@supabase/auth-ui-react', () => ({ Auth: vi.fn(() => null) }));

test.each([
  ['signin', SignIn],
  ['signup', SignUp]
] as const)('%s magic links follow the browser origin', (source, Form) => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://other.example.invalid');
  renderToStaticMarkup(createElement(Form));
  expect(vi.mocked(Auth).mock.calls[0][0].redirectTo).toBeUndefined();

  for (const origin of [
    'http://localhost:3000',
    'https://suxa-preview.example.invalid',
    'https://members.example.invalid'
  ]) {
    vi.stubGlobal('window', { location: { origin } });
    renderToStaticMarkup(createElement(Form));
    expect(vi.mocked(Auth).mock.lastCall?.[0].redirectTo).toBe(
      `${origin}/auth/callback?source=${source}`
    );
  }
});
