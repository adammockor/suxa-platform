import './server-context';
import { expect, test, vi } from 'vitest';
import { getSubscription } from '@/app/supabase-server';
import { getMembers } from '@/utils/supabase-admin';
import { admin, supabase } from './clients';

test.each(['active', 'trialing', 'canceled', null])(
  'selects the current membership for status %s',
  async (status) => {
    const row = status ? { id: 'sub_1', status } : null;
    const filter = vi.fn((_column: string, values: string[]) => ({
      maybeSingle: () => ({
        throwOnError: () => ({
          data: row && values.includes(row.status) ? row : null
        })
      })
    }));
    supabase.from.mockReturnValue({ select: () => ({ in: filter }) });

    const membership = await getSubscription();

    expect(supabase.from).toHaveBeenCalledWith('subscriptions');
    expect(filter).toHaveBeenCalledWith('status', expect.any(Array));
    expect(membership).toEqual(
      status === 'active' || status === 'trialing' ? row : null
    );
  }
);

test('a failed subscription query does not grant membership', async () => {
  const failure = new Error('Membership unavailable');
  const report = vi.spyOn(console, 'error').mockImplementation(() => {});
  const throwOnError = vi.fn().mockRejectedValue(failure);
  supabase.from.mockReturnValue({
    select: () => ({ in: () => ({ maybeSingle: () => ({ throwOnError }) }) })
  });
  try {
    await expect(getSubscription()).resolves.toBeNull();
    expect(throwOnError).toHaveBeenCalledOnce();
  } finally {
    report.mockRestore();
  }
});

test('the active-only directory requests newest first and respects email visibility', async () => {
  const hidden = { id: 'hidden', email_visible: false };
  const visible = { id: 'visible', email_visible: true };
  const order = vi
    .fn()
    .mockResolvedValue({ data: [{ users: hidden }, { users: visible }] });
  const filter = vi.fn(() => ({ order }));
  admin.from.mockReturnValue({ select: () => ({ eq: filter }) });
  const email = 'visible@example.invalid';
  admin.auth.admin.getUserById.mockResolvedValue({ data: { user: { email } } });

  const members = await getMembers();

  expect(admin.from).toHaveBeenCalledWith('subscriptions');
  expect(filter).toHaveBeenCalledWith('status', 'active');
  expect(order).toHaveBeenCalledWith('current_period_start', {
    ascending: false
  });
  expect(admin.auth.admin.getUserById).toHaveBeenCalledExactlyOnceWith(
    visible.id
  );
  expect(members).toEqual([hidden, { ...visible, email }]);
});
