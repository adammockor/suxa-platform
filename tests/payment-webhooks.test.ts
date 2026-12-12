import { beforeEach, expect, test, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { POST } from '@/app/api/webhooks/route';
import { admin, sendEmail, stripeClient as stripe } from './clients';

const verify = stripe.webhooks.constructEvent;
const raw = '{ "id": "evt_test" }\n';
function request(signed = true) {
  return new Request('https://members.example.invalid/api/webhooks', {
    method: 'POST',
    body: raw,
    headers: signed ? { 'stripe-signature': 'test-signature' } : {}
  });
}

beforeEach(() => {
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'synthetic');
});

function expectNoProcessing() {
  expect(admin.from).not.toHaveBeenCalled();
  expect(admin.auth.admin.getUserById).not.toHaveBeenCalled();
  expect(stripe.subscriptions.retrieve).not.toHaveBeenCalled();
  expect(stripe.customers.update).not.toHaveBeenCalled();
  expect(sendEmail).not.toHaveBeenCalled();
}

test.each(['missing secret', 'missing signature', 'invalid signature'])(
  'rejects %s without processing',
  async (reason) => {
    if (reason === 'missing secret')
      vi.stubEnv('STRIPE_WEBHOOK_SECRET', undefined);
    verify.mockImplementation(() => {
      throw new Error('Rejected signature');
    });
    const response = await POST(request(reason !== 'missing signature'));
    expect(response.status).toBe(400);
    if (reason === 'invalid signature') {
      expect(verify).toHaveBeenCalledExactlyOnceWith(
        raw,
        'test-signature',
        'synthetic'
      );
    } else expect(verify).not.toHaveBeenCalled();
    expectNoProcessing();
  }
);

async function deliver(type: string, object: object) {
  verify.mockReturnValue({ type, data: { object } });
  const response = await POST(request());
  expect(verify).toHaveBeenCalledExactlyOnceWith(
    raw,
    'test-signature',
    'synthetic'
  );
  return response;
}

async function accepted(type: string, object: object) {
  const response = await deliver(type, object);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ received: true });
}

test.each(['invoice.created', 'checkout.session.completed'])(
  'acknowledges %s outside subscription mode',
  async (type) => {
    await accepted(type, { mode: 'payment' });
    expectNoProcessing();
  }
);

test.each([
  'product.created',
  'product.updated',
  'price.created',
  'price.updated'
])('synchronizes %s', async (type) => {
  const product = type.startsWith('product.');
  const item = product
    ? { id: 'prod_1', name: 'Membership', active: true }
    : { id: 'price_1', product: 'prod_1', currency: 'eur', unit_amount: 2500 };
  const upsert = vi.fn().mockResolvedValue({ error: null });
  admin.from.mockReturnValue({ upsert });
  await accepted(type, item);
  expect(admin.from).toHaveBeenCalledExactlyOnceWith(
    product ? 'products' : 'prices'
  );
  expect(upsert).toHaveBeenCalledExactlyOnceWith([
    expect.objectContaining(
      product
        ? item
        : {
            id: 'price_1',
            product_id: 'prod_1',
            currency: 'eur',
            unit_amount: 2500
          }
    )
  ]);
  expect(sendEmail).not.toHaveBeenCalled();
});

const checkout = {
  mode: 'subscription',
  subscription: 'sub_1',
  customer: 'cus_1'
};
function subscriptionStorage(
  status: string,
  profile: { id: string; name: string | null } | null = {
    id: 'user-42',
    name: 'Test'
  }
) {
  const upsert = vi.fn().mockResolvedValue({ error: null });
  const customer = vi.fn(() => ({
    single: () => ({ data: { id: 'user-42' } })
  }));
  const member = vi.fn(() => ({
    single: () => ({
      data: {
        current_period_end: new Date(2030, 0, 15, 12).toISOString(),
        users: profile
      }
    })
  }));
  const matchUser = vi.fn().mockResolvedValue({ error: null });
  const update = vi.fn(() => ({ eq: matchUser }));
  admin.from.mockImplementation((table: string) => {
    switch (table) {
      case 'customers':
        return { select: () => ({ eq: customer }) };
      case 'subscriptions':
        return { upsert, select: () => ({ eq: member }) };
      case 'users':
        return { update };
      default:
        throw new Error('Unexpected table: ' + table);
    }
  });
  stripe.subscriptions.retrieve.mockResolvedValue({
    id: 'sub_1',
    status,
    items: { data: [{ price: { id: 'price_1' } }] },
    created: 86400,
    current_period_start: 86400,
    current_period_end: 172800,
    default_payment_method: {
      customer: 'cus_1',
      type: 'card',
      card: { last4: '1234' },
      billing_details: { name: 'Test', phone: '000', address: { city: 'Test' } }
    }
  });
  return { upsert, customer, member, update, matchUser };
}

test.each([
  {
    type: 'customer.subscription.created',
    status: 'trialing',
    copyBilling: true
  },
  {
    type: 'customer.subscription.updated',
    status: 'active',
    copyBilling: false
  },
  {
    type: 'customer.subscription.deleted',
    status: 'canceled',
    copyBilling: false
  },
  { type: 'checkout.session.completed', status: 'active', copyBilling: true }
])(
  'synchronizes $type and triggers only its side effects',
  async ({ type, status, copyBilling }) => {
    const { upsert, customer, member, update, matchUser } =
      subscriptionStorage(status);
    const email = 'member@example.invalid';
    admin.auth.admin.getUserById.mockResolvedValue({
      data: { user: { email } }
    });
    const completed = type === 'checkout.session.completed';
    await accepted(
      type,
      completed ? checkout : { id: 'sub_1', customer: 'cus_1' }
    );
    expect(customer).toHaveBeenCalledExactlyOnceWith(
      'stripe_customer_id',
      'cus_1'
    );
    expect(stripe.subscriptions.retrieve).toHaveBeenCalledExactlyOnceWith(
      'sub_1',
      { expand: ['default_payment_method'] }
    );
    expect(upsert).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ id: 'sub_1', user_id: 'user-42', status })
    ]);
    if (copyBilling) {
      expect(stripe.customers.update).toHaveBeenCalledExactlyOnceWith('cus_1', {
        name: 'Test',
        phone: '000',
        address: { city: 'Test' }
      });
      expect(update).toHaveBeenCalledExactlyOnceWith({
        billing_address: { city: 'Test' },
        payment_method: { last4: '1234' }
      });
      expect(matchUser).toHaveBeenCalledExactlyOnceWith('id', 'user-42');
    } else {
      expect(update).not.toHaveBeenCalled();
      expect(stripe.customers.update).not.toHaveBeenCalled();
    }
    if (completed) {
      expect(member).toHaveBeenCalledExactlyOnceWith('id', 'sub_1');
      expect(admin.auth.admin.getUserById).toHaveBeenCalledExactlyOnceWith(
        'user-42'
      );
      expect(sendEmail).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ to: [email] })
      );
      expect(upsert).toHaveBeenCalledBefore(sendEmail);
    } else {
      expect(member).not.toHaveBeenCalled();
      expect(sendEmail).not.toHaveBeenCalled();
    }
  }
);

test('a failed subscription write returns 400 without sending a welcome email', async () => {
  const { upsert, member, update } = subscriptionStorage('active');
  upsert.mockResolvedValueOnce({ error: new Error('Write denied') });
  const response = await deliver('checkout.session.completed', checkout);
  expect(response.status).toBe(400);
  expect(upsert).toHaveBeenCalledOnce();
  expect(update).not.toHaveBeenCalled();
  expect(member).not.toHaveBeenCalled();
  expect(sendEmail).not.toHaveBeenCalled();
});

test('completed membership checkout sends one personalized welcome with the Slovak end date', async () => {
  const { upsert, member } = subscriptionStorage('active', {
    id: 'user-42',
    name: 'Eva'
  });
  const email = 'eva@example.invalid';
  admin.auth.admin.getUserById.mockResolvedValue({ data: { user: { email } } });
  await accepted('checkout.session.completed', checkout);
  expect(upsert).toHaveBeenCalledOnce();
  expect(upsert).toHaveBeenCalledBefore(member);
  expect(member).toHaveBeenCalledBefore(sendEmail);
  expect(sendEmail).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      to: [email],
      subject: 'Vitaj v SUXA!'
    })
  );
  const [[message]] = sendEmail.mock.calls;
  const html = renderToStaticMarkup(message.react);
  expect(html).toContain('Vitaj v SUXA, Eva!');
  expect(html).toContain('15.1.2030');
});

test('checkout without a linked profile skips the email lookup and delivery', async () => {
  const { upsert, member } = subscriptionStorage('active', null);
  await accepted('checkout.session.completed', checkout);
  expect(upsert).toHaveBeenCalledOnce();
  expect(member).toHaveBeenCalledExactlyOnceWith('id', 'sub_1');
  expect(admin.auth.admin.getUserById).not.toHaveBeenCalled();
  expect(sendEmail).not.toHaveBeenCalled();
});

test('a member without an email address receives no welcome message', async () => {
  const { upsert } = subscriptionStorage('active');
  admin.auth.admin.getUserById.mockResolvedValue({
    data: { user: { email: null } }
  });
  await accepted('checkout.session.completed', checkout);
  expect(upsert).toHaveBeenCalledOnce();
  expect(admin.auth.admin.getUserById).toHaveBeenCalledExactlyOnceWith(
    'user-42'
  );
  expect(sendEmail).not.toHaveBeenCalled();
});

test.each(['rejection', 'error response'])(
  'checkout remains acknowledged after a Resend %s',
  async (failure) => {
    const { upsert } = subscriptionStorage('active');
    const email = 'member@example.invalid';
    admin.auth.admin.getUserById.mockResolvedValue({
      data: { user: { email } }
    });
    if (failure === 'rejection') {
      sendEmail.mockRejectedValueOnce(new Error('Delivery unavailable'));
    } else {
      sendEmail.mockResolvedValueOnce({
        data: null,
        error: { message: 'Delivery unavailable' }
      });
    }
    await accepted('checkout.session.completed', checkout);
    expect(upsert).toHaveBeenCalledOnce();
    expect(upsert).toHaveBeenCalledBefore(sendEmail);
    expect(sendEmail).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ to: [email] })
    );
  }
);
