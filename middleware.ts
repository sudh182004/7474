import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Simple tenant middleware: derive workspace slug from hostname.
 * For local development, if host is "slug.localhost" or "slug.localhost:3000",
 * use the first label as workspace slug. Otherwise default to 'default'.
 */
export function middleware(request: NextRequest) {
  const host = request.headers.get('host') || '';
  // remove port
  const hostNoPort = host.split(':')[0];
  const parts = hostNoPort.split('.');

  let slug = 'default';
  if (parts.length >= 3) {
    // subdomain.example.com -> subdomain
    slug = parts[0];
  } else if (parts.length === 2 && parts[1] === 'localhost') {
    // slug.localhost
    slug = parts[0];
  }

  const res = NextResponse.next();
  // set cookie if not present
  const existing = request.cookies.get('workspace_slug');
  if (!existing) {
    res.cookies.set('workspace_slug', slug, { path: '/' });
  }

  return res;
}

export const config = {
  matcher: '/:path*',
};
