// Usuarios de la plataforma. Todos pueden publicar avisos de ambos tipos;
// ADMIN además accede al panel administrativo (/admin) para moderar.

export const USER_ROLES = {
  USER: 'Usuario',
  ADMIN: 'Administrador',
} as const;
export type UserRole = keyof typeof USER_ROLES;

export const USER_STATUSES = {
  ACTIVE: 'Activo',
  SUSPENDED: 'Suspendido',
} as const;
export type UserStatus = keyof typeof USER_STATUSES;
