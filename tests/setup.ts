import { vi } from 'vitest';
import { admin, sendEmail, stripeClient, supabase } from './clients';

// Keep this as the worker's default when Vitest restores per-test stubs.
globalThis.fetch = async () => {
  throw new Error('Unexpected fetch in offline test');
};

vi.mock('@stripe/stripe-js', () => ({ loadStripe: vi.fn() }));

vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendEmail };
  }
}));

vi.mock('@supabase/supabase-js', () => ({ createClient: () => admin }));
vi.mock('@supabase/auth-helpers-nextjs', () => ({
  createMiddlewareClient: () => supabase,
  createPagesBrowserClient: () => supabase,
  createRouteHandlerClient: () => supabase,
  createServerActionClient: () => supabase,
  createServerComponentClient: () => supabase
}));

vi.mock('stripe', () => ({
  default: class {
    constructor() {
      return stripeClient;
    }
  }
}));
