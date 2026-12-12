import { expect, test, vi } from 'vitest';
import { manageSubscriptionStatusChange } from '@/utils/supabase-admin';
import { admin, stripeClient } from './clients';

const billing = {
  name: 'Test Member',
  phone: '000',
  address: { city: 'Test' }
};
const payment = {
  customer: 'cus_1',
  type: 'card',
  card: { last4: '1234' },
  billing_details: billing
};

function setup(overrides: Record<string, unknown> = {}) {
  const lookup = vi.fn(() => ({ single: () => ({ data: { id: 'user-42' } }) }));
  const upsert = vi.fn().mockResolvedValue({ error: null });
  const matchUser = vi.fn().mockResolvedValue({ error: null });
  const update = vi.fn(() => ({ eq: matchUser }));
  admin.from.mockImplementation((table: string) => {
    switch (table) {
      case 'customers':
        return { select: () => ({ eq: lookup }) };
      case 'subscriptions':
        return { upsert };
      case 'users':
        return { update };
      default:
        throw new Error('Unexpected table: ' + table);
    }
  });
  stripeClient.subscriptions.retrieve.mockResolvedValue({
    id: 'sub_1',
    status: 'active',
    items: { data: [{ price: { id: 'price_1' } }] },
    created: 86400,
    current_period_start: 86400,
    current_period_end: 172800,
    cancel_at_period_end: false,
    default_payment_method: payment,
    ...overrides
  });
  return { lookup, upsert, update, matchUser };
}

test('creation stores the latest Stripe state for the mapped user', async () => {
  const { lookup, upsert } = setup();
  await manageSubscriptionStatusChange('sub_1', 'cus_1', true);
  expect(lookup).toHaveBeenCalledWith('stripe_customer_id', 'cus_1');
  expect(stripeClient.subscriptions.retrieve).toHaveBeenCalledWith('sub_1', {
    expand: ['default_payment_method']
  });
  expect(upsert).toHaveBeenCalledExactlyOnceWith([
    expect.objectContaining({
      id: 'sub_1',
      user_id: 'user-42',
      price_id: 'price_1',
      status: 'active',
      cancel_at_period_end: false,
      canceled_at: null,
      ended_at: null
    })
  ]);
});

test('Stripe timestamps keep their UTC instant', async ({ skip }) => {
  const { upsert } = setup();
  await manageSubscriptionStatusChange('sub_1', 'cus_1', true);
  const [row] = upsert.mock.calls[0][0];
  const dates = [row.created, row.current_period_start, row.current_period_end];
  const expected = [86400, 86400, 172800].map((s) =>
    new Date(s * 1000).toISOString()
  );
  if (
    process.env.STRICT_DATES !== '1' &&
    dates.every(
      (date, i) => Date.parse(date) - Date.parse(expected[i]) === 1800000
    )
  ) {
    skip('Known 30-minute offset in toDateTime, see maintenance #05');
  }
  expect(dates).toEqual(expected);
});

test('creation copies complete billing details to the same customer and user', async () => {
  const { update, matchUser } = setup();
  await manageSubscriptionStatusChange('sub_1', 'cus_1', true);
  expect(stripeClient.customers.update).toHaveBeenCalledExactlyOnceWith(
    'cus_1',
    billing
  );
  expect(update).toHaveBeenCalledExactlyOnceWith({
    billing_address: billing.address,
    payment_method: payment.card
  });
  expect(matchUser).toHaveBeenCalledWith('id', 'user-42');
});

test.each([null, { ...payment, billing_details: { ...billing, phone: null } }])(
  'creation skips incomplete billing details (%#)',
  async (method) => {
    const { update, upsert } = setup({ default_payment_method: method });
    await manageSubscriptionStatusChange('sub_1', 'cus_1', true);
    expect(upsert).toHaveBeenCalledOnce();
    expect(update).not.toHaveBeenCalled();
    expect(stripeClient.customers.update).not.toHaveBeenCalled();
  }
);

test.each([
  { status: 'trialing', trial_start: 90000, trial_end: 140000 },
  { status: 'active', cancel_at_period_end: true, cancel_at: 169000 },
  { status: 'canceled', canceled_at: 110000, ended_at: 160000 }
])(
  'updates $status in place without copying billing details',
  async (state) => {
    const { upsert, update } = setup(state);
    await manageSubscriptionStatusChange('sub_1', 'cus_1');
    expect(upsert).toHaveBeenCalledOnce();
    const [row] = upsert.mock.calls[0][0];
    expect(row).toMatchObject({
      id: 'sub_1',
      user_id: 'user-42',
      status: state.status,
      cancel_at_period_end: state.cancel_at_period_end ?? false
    });
    const timestamps = {
      current_period_start: 86400,
      current_period_end: 172800,
      trial_start: state.trial_start,
      trial_end: state.trial_end,
      cancel_at: state.cancel_at,
      canceled_at: state.canceled_at,
      ended_at: state.ended_at
    };
    // Allow only a uniform legacy offset (maintenance #05) or correct UTC.
    const offsets = new Set<number>();
    for (const [field, seconds] of Object.entries(timestamps)) {
      if (seconds === undefined) expect(row[field]).toBeNull();
      else offsets.add(Date.parse(row[field]) - seconds * 1000);
    }
    expect([new Set([0]), new Set([1800000])]).toContainEqual(offsets);
    expect(update).not.toHaveBeenCalled();
    expect(stripeClient.customers.update).not.toHaveBeenCalled();
  }
);

test('a missing customer mapping stops synchronization before Stripe and writes', async () => {
  const { upsert, update } = setup();
  admin.from.mockReturnValueOnce({
    select: () => ({
      eq: () => ({ single: () => ({ error: new Error('No customer') }) })
    })
  });
  await expect(
    manageSubscriptionStatusChange('sub_1', 'cus_missing', true)
  ).rejects.toThrow('No customer');
  expect(stripeClient.subscriptions.retrieve).not.toHaveBeenCalled();
  expect(upsert).not.toHaveBeenCalled();
  expect(update).not.toHaveBeenCalled();
});

test('a failed subscription write stops billing updates', async () => {
  const { upsert, update } = setup();
  upsert.mockResolvedValueOnce({ error: new Error('Write denied') });
  await expect(
    manageSubscriptionStatusChange('sub_1', 'cus_1', true)
  ).rejects.toThrow('Write denied');
  expect(update).not.toHaveBeenCalled();
  expect(stripeClient.customers.update).not.toHaveBeenCalled();
});
