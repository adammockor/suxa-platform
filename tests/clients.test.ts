import { expect, test, vi } from 'vitest';
import { stripe } from '@/utils/stripe';
import { getMembers } from '@/utils/supabase-admin';
import { sendEmailWelcome } from '@/utils/resend';
import { admin, sendEmail } from './clients';

const importFetch = globalThis.fetch;

test('fetch is offline during imports and tests', async () => {
  for (const request of [importFetch, globalThis.fetch]) {
    await expect(request('data:text/plain,probe')).rejects.toThrow(
      'Unexpected fetch in offline test'
    );
  }
});

test('welcome mail stays in the test process', async () => {
  const email = 'member@example.invalid';
  await sendEmailWelcome({ email, endPeriod: '1.1.2030' });
  expect(sendEmail).toHaveBeenCalledWith(
    expect.objectContaining({ to: [email] })
  );
});

test.each([1, 2])('Stripe starts clean in case %i', async () => {
  const create = vi.mocked(stripe.checkout.sessions.create);
  expect(create).not.toHaveBeenCalled();
  expect(create.getMockImplementation()).toBeUndefined();
  create.mockRejectedValue(new Error('offline'));
  await expect(
    create({ success_url: 'https://example.invalid/success' })
  ).rejects.toThrow('offline');
});

test('the directory uses the isolated Supabase admin client', async () => {
  const order = vi.fn().mockResolvedValue({ data: [], error: null });
  admin.from.mockReturnValueOnce({
    select: () => ({ eq: () => ({ order }) })
  });
  await expect(getMembers()).resolves.toEqual([]);
  expect(admin.from).toHaveBeenCalledWith('subscriptions');
});
