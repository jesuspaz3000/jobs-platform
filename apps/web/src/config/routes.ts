// Rutas de la web en un solo lugar (evita strings repetidos en enlaces y redirecciones).
export const routes = {
  home: '/',
  posts: '/avisos',
  newPost: '/avisos/publicar',
  login: '/ingresar',
  register: '/registro',
  account: '/mi-cuenta',
  admin: {
    home: '/admin',
    posts: '/admin/avisos',
    users: '/admin/usuarios',
    trades: '/admin/oficios',
  },
} as const;

/** Rutas que exigen sesión (chequeo optimista en src/proxy.ts). */
export const PRIVATE_PREFIXES = [routes.account, routes.newPost, routes.admin.home];
