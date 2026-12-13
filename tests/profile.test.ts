import './server-context';
import { expect, test, vi } from 'vitest';
import { revalidatePath } from 'next/cache';
import { update } from '@/app/profile/actions';
import { sendEmail, supabase } from './clients';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

function profileForm() {
  const form = new FormData();
  const fields = {
    name: 'Eva',
    surename: 'Testová',
    organization: 'Studio',
    job_role: 'Výskumník',
    years_of_experience: '7',
    city: 'Košice',
    bio: 'Výskum služieb',
    linkedin: 'https://example.invalid/eva',
    website: 'https://example.invalid',
    interests: 'Dizajn',
    expectations: 'Spolupráca',
    email: 'eva@example.invalid'
  };
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return form;
}

function signedInProfile(error: Error | null = null) {
  const user = { id: 'user-42' };
  supabase.auth.getSession.mockResolvedValue({ data: { session: { user } } });
  supabase.auth.getUser.mockResolvedValue({ data: { user } });
  const match = vi.fn().mockResolvedValue({ error });
  const write = vi.fn((_fields: Record<string, unknown>) => ({ eq: match }));
  supabase.from.mockReturnValue({ update: write });
  return { write, match };
}

test('registration saves the signed-in profile and consent, then refreshes the profile', async () => {
  const { write, match } = signedInProfile();
  const form = profileForm();
  form.set('gdpr_consent', 'on');
  form.set('email_visible', 'on');

  await expect(update(null, form)).resolves.toEqual({ type: 'success' });

  expect(supabase.from).toHaveBeenCalledExactlyOnceWith('users');
  expect(write).toHaveBeenCalledExactlyOnceWith({
    name: 'Eva',
    surename: 'Testová',
    organization: 'Studio',
    job_role: 'Výskumník',
    years_of_experience: 7,
    city: 'Košice',
    bio: 'Výskum služieb',
    linkedin: 'https://example.invalid/eva',
    website: 'https://example.invalid',
    interests: 'Dizajn',
    expectations: 'Spolupráca',
    email_visible: true,
    gdpr_consent: true
  });
  expect(match).toHaveBeenCalledExactlyOnceWith('id', 'user-42');
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/profile');
  expect(match).toHaveBeenCalledBefore(vi.mocked(revalidatePath));
  expect(sendEmail).not.toHaveBeenCalled();
});

test('editing hides unchecked email, preserves consent and uses the custom role', async () => {
  const { write, match } = signedInProfile();
  const form = profileForm();
  form.set('job_role', 'Iné');
  form.set('job_role_other', 'Ilustrátorka');
  form.set('id', 'another-user');

  await expect(update(null, form)).resolves.toEqual({ type: 'success' });

  expect(write).toHaveBeenCalledOnce();
  const [[fields]] = write.mock.calls;
  expect(fields).toMatchObject({
    job_role: 'Ilustrátorka',
    email_visible: false
  });
  expect(fields.gdpr_consent).toBeUndefined();
  expect(fields).not.toHaveProperty('email');
  expect(fields).not.toHaveProperty('id');
  expect(match).toHaveBeenCalledExactlyOnceWith('id', 'user-42');
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith('/profile');
  expect(sendEmail).not.toHaveBeenCalled();
});

test('a failed profile write returns an error without revalidation or email', async () => {
  const { write, match } = signedInProfile(new Error('Write rejected'));
  await expect(update(null, profileForm())).resolves.toEqual({ type: 'error' });
  expect(write).toHaveBeenCalledOnce();
  expect(match).toHaveBeenCalledExactlyOnceWith('id', 'user-42');
  expect(revalidatePath).not.toHaveBeenCalled();
  expect(sendEmail).not.toHaveBeenCalled();
});
