import { cookieStore } from './server-context';
import { createServerClient } from '@supabase/ssr';
import { beforeEach, expect, test, vi } from 'vitest';
import { isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import dashboard from '@/app/(dashboard)/page';
import Navbar from '@/components/ui/Navbar/Navbar';
import signIn from '@/app/signin/page';
import signUp from '@/app/signup/page';
import profile from '@/app/profile/page';
import registration from '@/app/registration/page';
import member from '@/app/member/page';
import services from '@/app/services/page';
import thankYou from '@/app/member/thank-you/page';
import { update } from '@/app/profile/actions';
import { admin, supabase } from './clients';

vi.mock('next/navigation', () => ({
  redirect(path: string) {
    throw new Error('redirect:' + path);
  }
}));

const user = { id: 'member-1' };
const details = { ...user, name: 'Test', surename: 'Member', job_role: 'UX' };

function setSession(signedIn: boolean) {
  const session = signedIn ? { user } : null;
  supabase.auth.getSession.mockResolvedValue({ data: { session } });
  supabase.auth.getUser.mockResolvedValue({
    data: { user: session?.user ?? null }
  });
}

function setRows({
  hasProfile,
  subscribed
}: {
  hasProfile: boolean;
  subscribed: boolean;
}) {
  const subscription = subscribed
    ? { status: 'active', current_period_end: '2030-01-01' }
    : null;
  supabase.from.mockImplementation((table: string) => ({
    select: () => ({
      single: () => ({ data: hasProfile ? details : null }),
      in: () => ({
        maybeSingle: () => ({ throwOnError: () => ({ data: subscription }) })
      }),
      eq() {
        return this;
      },
      order() {
        return this;
      },
      data: table === 'products' ? [] : null
    })
  }));
  admin.from.mockReturnValue({
    select: () => ({
      eq: () => ({
        order: () => ({
          data: [{ users: { ...details, name: 'DirectoryFixture' } }]
        })
      })
    })
  });
}

beforeEach(() => {
  setSession(false);
  setRows({ hasProfile: false, subscribed: false });
});

test.each([
  ['/signin', signIn],
  ['/signup', signUp]
] as const)('%s is only shown without a session', async (_, page) => {
  expect(isValidElement(await page())).toBe(true);
  setSession(true);
  await expect(page()).rejects.toThrow(/^redirect:\/$/);
});

const profileRequired = [
  ['/profile', profile],
  ['/registration', registration],
  ['/member', member],
  ['/services', services]
] as const;

test.each([
  ...profileRequired,
  ['/', dashboard],
  ['/member/thank-you', thankYou]
] as const)('anonymous request to %s goes to sign-in', async (_, page) => {
  await expect(page()).rejects.toThrow(/^redirect:\/signin$/);
});

test.each(profileRequired)(
  '%s requires a profile even with a session',
  async (_, page) => {
    setSession(true);
    await expect(page()).rejects.toThrow(/^redirect:\/signin$/);
  }
);

test.each([
  ['/services', services],
  ['/member/thank-you', thankYou]
] as const)('%s requires membership', async (_, page) => {
  setSession(true);
  setRows({ hasProfile: true, subscribed: false });
  await expect(page()).rejects.toThrow(/^redirect:\/member$/);
  setRows({ hasProfile: true, subscribed: true });
  expect(isValidElement(await page())).toBe(true);
});

test('the dashboard offers registration before payment and lists members only with access', async () => {
  setSession(true);
  const incomplete = renderToStaticMarkup(await dashboard());
  expect(incomplete).toContain('href="/registration"');
  expect(incomplete).not.toContain('DirectoryFixture');
  setRows({ hasProfile: true, subscribed: false });
  const unpaid = renderToStaticMarkup(await dashboard());
  expect(unpaid).toContain('href="/member"');
  expect(unpaid).not.toContain('DirectoryFixture');
  expect(admin.from).not.toHaveBeenCalled();
  setRows({ hasProfile: true, subscribed: true });
  expect(renderToStaticMarkup(await dashboard())).toContain('DirectoryFixture');
});

test('after sign-out the next request cannot display or update the profile', async () => {
  setSession(true);
  setRows({ hasProfile: true, subscribed: false });
  expect(isValidElement(await profile())).toBe(true);

  // Simulate the session returned on the next request, without clicking the UI.
  setSession(false);
  await expect(profile()).rejects.toThrow(/^redirect:\/signin$/);
  supabase.from.mockClear();
  await expect(update(null, new FormData())).resolves.toEqual({
    type: 'error'
  });
  expect(supabase.from).not.toHaveBeenCalled();
});

test('an anonymous dashboard request does not read the privileged directory', async () => {
  await expect(dashboard()).rejects.toThrow(/^redirect:\/signin$/);
  expect(admin.from).not.toHaveBeenCalled();
});

test('a rejected identity cannot use existing membership data', async () => {
  unverifiedSession();
  setRows({ hasProfile: true, subscribed: true });
  await expect(dashboard()).rejects.toThrow(/^redirect:\/signin$/);
  expect(supabase.auth.getUser).toHaveBeenCalled();
  expect(admin.from).not.toHaveBeenCalled();
});

test('navigation skips the membership lookup when identity verification fails', async () => {
  unverifiedSession();
  setRows({ hasProfile: true, subscribed: true });
  await Navbar();
  expect(supabase.auth.getUser).toHaveBeenCalledOnce();
  expect(supabase.from).not.toHaveBeenCalled();
});

test('a profile action persists cookie expiry even when verification fails', async () => {
  supabase.auth.getUser.mockImplementationOnce(async () => {
    const options = vi.mocked(createServerClient).mock.calls[0][2];
    await options.cookies.setAll!(
      [{ name: 'expired', value: '', options: { maxAge: 0, path: '/' } }],
      {}
    );
    return { data: { user: null }, error: new Error('Expired') };
  });
  await expect(update(null, new FormData())).resolves.toEqual({
    type: 'error'
  });
  expect(cookieStore.set).toHaveBeenCalledExactlyOnceWith('expired', '', {
    maxAge: 0,
    path: '/'
  });
  expect(supabase.from).not.toHaveBeenCalled();
});

function unverifiedSession() {
  supabase.auth.getSession.mockResolvedValue({ data: { session: { user } } });
  supabase.auth.getUser.mockResolvedValue({
    data: { user: null },
    error: new Error('Unverified identity')
  });
  const write = vi.fn(() => ({ eq: () => ({ error: 'Denied' }) }));
  supabase.from.mockReturnValue({ update: write });
  return write;
}

test('a denied profile change never returns success', async () => {
  unverifiedSession();
  await expect(update(null, new FormData())).resolves.toEqual({
    type: 'error'
  });
});

test('unverified session data cannot trigger a profile write', async () => {
  const write = unverifiedSession();
  await expect(update(null, new FormData())).resolves.toEqual({
    type: 'error'
  });
  expect(write).not.toHaveBeenCalled();
});
