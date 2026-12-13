import { cookies } from 'next/headers';
import { serverClient } from './supabase-ssr';

// Route handlers own their response headers. Next.js sets no-store for Server Actions.
export async function authenticatedClient(responseHeaders?: Headers) {
  const store = await cookies();
  const supabase = serverClient({
    getAll: () => store.getAll(),
    setAll(changes, cacheHeaders) {
      for (const [name, value] of Object.entries(cacheHeaders)) {
        responseHeaders?.set(name, value);
      }
      for (const { name, value, options } of changes) {
        store.set(name, value, options);
      }
    }
  });
  const { data, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : data.user };
}
