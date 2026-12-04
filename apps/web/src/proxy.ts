import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { PRIVATE_PREFIXES, routes } from '@/config/routes';

// Next.js 16: "proxy" reemplaza a "middleware" (runtime Node.js).
// Chequeo OPTIMISTA: solo mira si existe la cookie de sesión para no renderizar páginas privadas
// a visitantes sin sesión. La validación real (sesión vigente, rol del equipo) la hace la API.
// La landing y el listado de avisos son públicos: cualquiera puede mirar sin registrarse.

const SESSION_COOKIE = 'chambapro_sid';

const isPrivate = (pathname: string) =>
  PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isPrivate(pathname) && !request.cookies.has(SESSION_COOKIE)) {
    const url = new URL(routes.login, request.url);
    url.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|images|favicon.ico|sitemap.xml|robots.txt).*)'],
};
