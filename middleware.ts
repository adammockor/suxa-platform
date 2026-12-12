import { NextResponse, type NextRequest } from 'next/server';
import { requestClient } from '@/app/supabase-ssr';

// Static assets and Stripe webhooks do not use the visitor's session.
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|api/webhooks|favicon.ico|.*\\.(?:svg|png|doc)$).*)'
  ]
};

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const supabase = requestClient(request, response);
  await supabase.auth.getUser();

  // Forward refreshed cookies to Server Components on this same request.
  const changes = response.cookies.getAll();
  if (!changes.length) return response;
  const forwarded = NextResponse.next({
    request: { headers: request.headers },
    headers: response.headers
  });
  for (const cookie of changes) forwarded.cookies.set(cookie);
  return forwarded;
}
