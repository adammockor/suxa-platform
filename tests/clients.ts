import { vi } from 'vitest';

export const sendEmail = vi.fn();

export const admin = {
  from: vi.fn(),
  auth: { admin: { getUserById: vi.fn() } }
};

export const supabase = {
  from: vi.fn(),
  auth: {
    getUser: vi.fn(),
    getSession: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    signOut: vi.fn()
  }
};

export const stripeClient = {
  checkout: { sessions: { create: vi.fn() } },
  billingPortal: { sessions: { create: vi.fn() } },
  customers: { create: vi.fn(), update: vi.fn() },
  subscriptions: { retrieve: vi.fn() },
  webhooks: { constructEvent: vi.fn() }
};
