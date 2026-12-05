import { NextResponse, type NextRequest } from 'next/server';

// Force HTTPS and the canonical www host in production.
// Heroku terminates TLS at its router and passes the original scheme in x-forwarded-proto.
const CANONICAL_HOST = 'www.tkdloverspak.com';

export function proxy(request: NextRequest) {
  if (process.env.NODE_ENV !== 'production') return NextResponse.next();

  const proto = request.headers.get('x-forwarded-proto');
  const host = (request.headers.get('host') || '').toLowerCase();
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  if (isLocal) return NextResponse.next();

  const needsHttps = proto === 'http';
  const needsWww = host === 'tkdloverspak.com';

  if (needsHttps || needsWww) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL_HOST}`);
    return NextResponse.redirect(url, 308);
  }
  return NextResponse.next();
}

export const config = {
  // Skip static assets and image optimizer for speed; they are only reached via HTTPS pages anyway.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.png|assets/).*)'],
};
