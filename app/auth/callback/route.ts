import { NextResponse, type NextRequest } from 'next/server';
import { requestClient } from '@/app/supabase-ssr';

export async function GET(request: NextRequest) {
  const { origin, searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const path = searchParams.get('source') === 'signup' ? '/registration' : '/';
  const response = NextResponse.redirect(new URL(path, origin));

  if (code) {
    const supabase = requestClient(request, response);
    await supabase.auth.exchangeCodeForSession(code);
  }

  return response;
}
