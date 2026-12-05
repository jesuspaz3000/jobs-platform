// Rutas de la web en un solo lugar (evita strings repetidos en enlaces y redirecciones).
// URLs, anclas y parámetros en inglés; los textos que ve el usuario, en español.
export const routes = {
  home: '/',
  posts: '/jobs',
  /** Directorio de personas disponibles. */
  workers: '/workers',
  newPost: '/jobs/new',
  post: (id: number) => `/jobs/${id}`,
  editPost: (id: number) => `/jobs/${id}/edit`,
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  account: '/account',
  profile: '/account/profile',
  myPosts: '/account/jobs',
  /** Campana: interesados en mis avisos y trabajos a los que postulé que ya se cubrieron. */
  notifications: '/account/notifications',
  /** Perfil público (link para compartir). */
  publicProfile: (id: number) => `/profile/${id}`,
  admin: {
    home: '/admin',
    posts: '/admin/jobs',
    users: '/admin/users',
    trades: '/admin/trades',
  },
} as const;

/** Rutas que exigen sesión (chequeo optimista en src/proxy.ts). */
export const PRIVATE_PREFIXES = [routes.account, routes.newPost, routes.admin.home];
