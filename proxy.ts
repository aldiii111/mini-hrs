import { NextRequest, NextResponse } from 'next/server';
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/session-token';

const PUBLIC_AUTH_PAGES = new Set(['/login', '/signup']);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    pathname === '/icon.png' ||
    pathname.startsWith('/brand/')
  ) {
    return NextResponse.next();
  }

  if (
    pathname.startsWith('/api/auth/') ||
    pathname === '/api/auth' ||
    (pathname === '/api/departments' && request.method === 'GET')
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (pathname.startsWith('/api/')) {
    if (!session) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu.' },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  if (PUBLIC_AUTH_PAGES.has(pathname)) {
    if (session !== null) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (pathname.startsWith('/admin') && session.role !== 'ADMIN') {
    return NextResponse.redirect(new URL('/?notice=admin_only', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|brand/|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp|woff|woff2|css|js|map)$).*)',
  ],
};
