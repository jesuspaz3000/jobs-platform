import { isStaff, type SessionUser } from '@jobs/contracts';
import { routes } from '@/config/routes';

const AUTH_PAGES = [routes.login, routes.register, routes.forgotPassword, routes.resetPassword];

/**
 * Valida el ?next= del login: solo rutas internas ("/algo"). Rechaza "//otro.com", "/\otro.com"
 * y URLs absolutas: el login no debe servir para redirigir a otra web (open redirect).
 */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  if (AUTH_PAGES.some((p) => next === p || next.startsWith(`${p}?`) || next.startsWith(`${p}/`))) return null;
  return next;
}

/** Destino tras ingresar: la página que pidió sesión; si no, equipo -> panel, usuario -> landing. */
export function afterLoginPath(user: Pick<SessionUser, 'role'>, next: string | null | undefined): string {
  return safeNext(next) ?? (isStaff(user.role) ? routes.admin.home : routes.home);
}

/** Destino tras registrarse: la página que pidió sesión; si no, completar el perfil. */
export function afterRegisterPath(next: string | null | undefined): string {
  return safeNext(next) ?? `${routes.account}?welcome=1`;
}

/** Enlace al login/registro conservando el destino. */
export function withNext(path: string, next: string | null | undefined): string {
  const safe = safeNext(next);
  return safe ? `${path}?next=${encodeURIComponent(safe)}` : path;
}
