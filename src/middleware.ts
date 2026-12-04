import { encodeId } from '@/utils/encode';
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  /**
   * Cari pattern UUID v4 di dalam path.
   * Contoh cocok:
   * /perusahaan/5583168f-4221-4bfd-b8ac-9271932e2041
   * /produk/4e54f723-fd78-4e13-888f-9aa15b9f2b22
   * test
   */
  const match = pathname.match(
    /^(\/[a-zA-Z0-9_-]+)\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})(\/.*)?$/
  );

  if (match) {
    const [, prefix, uuid, suffix = ''] = match;

    // Encode ID
    const encoded = encodeId(uuid);

    // Redirect ke versi encoded
    const redirectUrl = new URL(`${prefix}/${encoded}${suffix}`, request.url);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

// Terapkan ke semua route kecuali file statis & Next internal routes
export const config = {
  matcher: ['/((?!_next|api|static|favicon.ico).*)'],
};
