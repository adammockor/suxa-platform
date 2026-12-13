import { vi } from 'vitest';

// Node runs outside Next's React Server Components request context.
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  cache: (fn: unknown) => fn
}));
export const cookieStore = { getAll: vi.fn(() => []), set: vi.fn() };
vi.mock('next/headers', () => ({ cookies: () => cookieStore }));
