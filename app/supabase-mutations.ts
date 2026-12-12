import { cookies } from 'next/headers';
import { serverClient } from './supabase-ssr';

// Route handlers and Server Actions can persist cookie changes.
export async function authenticatedClient() {
  const store = await cookies();
  const supabase = serverClient({
    getAll: () => store.getAll(),
    setAll(changes) {
      for (const { name, value, options } of changes) {
        store.set(name, value, options);
      }
    }
  });
  const { data, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : data.user };
}
