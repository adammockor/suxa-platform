import { createServerClient, type CookieMethodsServer } from '@supabase/ssr';
import type { NextRequest, NextResponse } from 'next/server';
import type { Database } from '@/types_db';

export function serverClient(cookies: CookieMethodsServer) {
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies }
  );
}

export function requestClient(request: NextRequest, response: NextResponse) {
  return serverClient({
    getAll: () => request.cookies.getAll(),
    setAll(changes, headers) {
      for (const { name, value, options } of changes) {
        request.cookies.set(name, value);
        response.cookies.set(name, value, options);
      }
      for (const [name, value] of Object.entries(headers)) {
        response.headers.set(name, value);
      }
    }
  });
}
