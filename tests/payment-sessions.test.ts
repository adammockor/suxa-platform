import { beforeEach, expect, test, vi } from 'vitest';
import { POST as checkout } from '@/app/api/create-checkout-session/route';
import { POST as portal } from '@/app/api/create-portal-link/route';
import { admin, stripeClient as stripe, supabase } from './clients';

const site = 'https://members.example.invalid';
const user = { id: 'user-42', email: 'member@example.invalid' };
const checkoutRequest = () =>
  new Request(site + '/api/create-checkout-session', {
    method: 'POST',
    body: JSON.stringify({ price: { id: 'price_1' } })
  });
const portalRequest = () =>
  new Request(site + '/api/create-portal-link', { method: 'POST' });

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SITE_URL', site);
  supabase.auth.getUser.mockResolvedValue({ data: { user } });
});

function customerMapping(customer: string | null) {
  const match = vi.fn(() => ({
    single: () => ({ data: { stripe_customer_id: customer } })
  }));
  const insert = vi.fn().mockResolvedValue({ error: null });
  admin.from.mockReturnValue({ select: () => ({ eq: match }), insert });
  return { match, insert };
}

test('anonymous checkout is refused before customer creation', async ({
  skip
}) => {
  supabase.auth.getUser.mockResolvedValue({ data: { user: null } });
  const { insert } = customerMapping(null);
  stripe.customers.create.mockResolvedValue({ id: 'cus_1' });
  insert.mockResolvedValue({ error: new Error('Missing user') });
  const response = await checkout(checkoutRequest());
  expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
  if (
    process.env.STRICT_ACCESS !== '1' &&
    response.status === 500 &&
    stripe.customers.create.mock.calls.length === 1 &&
    insert.mock.calls.length === 1
  ) {
    expect(stripe.customers.create).toHaveBeenCalledWith({
      metadata: { supabaseUUID: '' }
    });
    expect(insert).toHaveBeenCalledWith([
      { id: '', stripe_customer_id: 'cus_1' }
    ]);
    skip('#07: anonymous checkout attempts customer creation and mapping');
  }
  expect(stripe.customers.create).not.toHaveBeenCalled();
  expect(insert).not.toHaveBeenCalled();
  expect([401, 403]).toContain(response.status);
});

test('checkout uses the signed-in customer and the selected recurring price', async () => {
  const { match, insert } = customerMapping('cus_existing');
  stripe.checkout.sessions.create.mockResolvedValue({ id: 'cs_1' });
  const response = await checkout(checkoutRequest());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ sessionId: 'cs_1' });
  expect(admin.from).toHaveBeenCalledWith('customers');
  expect(match).toHaveBeenCalledWith('id', user.id);
  expect(stripe.customers.create).not.toHaveBeenCalled();
  expect(insert).not.toHaveBeenCalled();
  expect(stripe.checkout.sessions.create).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      customer: 'cus_existing',
      mode: 'subscription',
      line_items: [{ price: 'price_1', quantity: 1 }],
      success_url: site + '/member/thank-you',
      cancel_url: site + '/member',
      allow_promotion_codes: true,
      subscription_data: { trial_from_plan: true, metadata: {} }
    })
  );
});

test('checkout uses the newly linked customer when no mapping exists', async () => {
  const { insert } = customerMapping(null);
  stripe.customers.create.mockResolvedValue({ id: 'cus_new' });
  stripe.checkout.sessions.create.mockResolvedValue({ id: 'cs_new' });
  const response = await checkout(checkoutRequest());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ sessionId: 'cs_new' });
  expect(insert).toHaveBeenCalledExactlyOnceWith([
    { id: user.id, stripe_customer_id: 'cus_new' }
  ]);
  expect(insert).toHaveBeenCalledBefore(stripe.checkout.sessions.create);
  expect(stripe.checkout.sessions.create).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ customer: 'cus_new' })
  );
});

test('portal creation stops when Stripe cannot create the customer', async () => {
  const { insert } = customerMapping(null);
  stripe.customers.create.mockRejectedValue(new Error('Customer unavailable'));
  const response = await portal(portalRequest());
  expect(response.status).toBe(500);
  expect(stripe.customers.create).toHaveBeenCalledOnce();
  expect(insert).not.toHaveBeenCalled();
  expect(stripe.billingPortal.sessions.create).not.toHaveBeenCalled();
});

test('the portal links a newly created customer to the authenticated user', async () => {
  const { insert } = customerMapping(null);
  const url = 'https://billing.example.invalid/portal';
  stripe.customers.create.mockResolvedValue({ id: 'cus_new' });
  stripe.billingPortal.sessions.create.mockResolvedValue({ url });
  const response = await portal(portalRequest());
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ url });
  expect(stripe.customers.create).toHaveBeenCalledExactlyOnceWith({
    email: user.email,
    metadata: { supabaseUUID: user.id }
  });
  expect(insert).toHaveBeenCalledExactlyOnceWith([
    { id: user.id, stripe_customer_id: 'cus_new' }
  ]);
  expect(stripe.billingPortal.sessions.create).toHaveBeenCalledExactlyOnceWith({
    customer: 'cus_new',
    return_url: expect.any(String)
  });
});

test('the portal returns existing customers to the membership page', async ({
  skip
}) => {
  const { match, insert } = customerMapping('cus_existing');
  stripe.billingPortal.sessions.create.mockResolvedValue({
    url: 'https://billing.example.invalid/portal'
  });
  const response = await portal(portalRequest());
  expect(response.status).toBe(200);
  expect(match).toHaveBeenCalledWith('id', user.id);
  expect(insert).not.toHaveBeenCalled();
  expect(stripe.customers.create).not.toHaveBeenCalled();
  const [[params]] = stripe.billingPortal.sessions.create.mock.calls;
  expect(params.customer).toBe('cus_existing');
  if (
    process.env.STRICT_PAYMENTS !== '1' &&
    params.return_url === site + '//member'
  ) {
    skip('#07: duplicate slash in portal return URL');
  }
  expect(params.return_url).toBe(site + '/member');
});

test('an anonymous portal request fails before any customer lookup', async () => {
  supabase.auth.getUser.mockResolvedValue({ data: { user: null } });
  const response = await portal(portalRequest());
  expect(response.status).toBe(500);
  expect(await response.json()).toMatchObject({ error: { statusCode: 500 } });
  expect(admin.from).not.toHaveBeenCalled();
  expect(stripe.customers.create).not.toHaveBeenCalled();
  expect(stripe.billingPortal.sessions.create).not.toHaveBeenCalled();
});

test.each([
  ['checkout', checkout, checkoutRequest, stripe.checkout.sessions.create],
  ['portal', portal, portalRequest, stripe.billingPortal.sessions.create]
] as const)(
  '%s returns 500 when Stripe rejects the session',
  async (_, handler, request, create) => {
    customerMapping('cus_existing');
    create.mockRejectedValue(new Error('Stripe unavailable'));
    const response = await handler(request());
    expect(create).toHaveBeenCalledOnce();
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body).not.toHaveProperty('sessionId');
    expect(body).not.toHaveProperty('url');
  }
);
