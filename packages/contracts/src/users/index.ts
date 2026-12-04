import { z } from 'zod';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, type Paginated } from '../common/index.js';

// Usuarios de la plataforma. Todos pueden publicar avisos de ambos tipos;
// MODERATOR además entra al panel (/admin) a moderar avisos y cuentas; ADMIN puede todo.

export const USER_ROLES = {
  USER: 'Usuario',
  MODERATOR: 'Moderador',
  ADMIN: 'Administrador',
} as const;
export type UserRole = keyof typeof USER_ROLES;

const ROLE_RANK: Record<UserRole, number> = { USER: 0, MODERATOR: 1, ADMIN: 2 };

/** Equipo: entra al panel /admin. */
export const isStaff = (role: UserRole) => ROLE_RANK[role] > 0;

/** Solo se actúa sobre cuentas de menor rango (así nadie actúa sobre sí mismo ni sobre otro administrador). */
export const outranks = (actor: UserRole, target: UserRole) => isStaff(actor) && ROLE_RANK[actor] > ROLE_RANK[target];

export const USER_STATUSES = {
  ACTIVE: 'Activo',
  SUSPENDED: 'Suspendido',
} as const;
export type UserStatus = keyof typeof USER_STATUSES;

// ---------- Campos reutilizables ----------

/**
 * Celular peruano: 9 dígitos que empiezan con 9. Acepta espacios, guiones y el prefijo +51 / 51;
 * siempre se normaliza a E.164 (+519XXXXXXXX), que es lo que se guarda y lo que usa wa.me.
 */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-().]/g, '').replace(/^\+?51(?=9\d{8}$)/, ''))
  .pipe(z.string().regex(/^9\d{8}$/, 'Celular inválido: 9 dígitos que empiezan con 9'))
  .transform((v) => `+51${v}`);

export const emailSchema = z.string().trim().toLowerCase().max(255).pipe(z.email('Correo inválido'));

/** Correo opcional: el campo vacío del formulario se toma como "sin correo". */
export const optionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || undefined)
  .pipe(emailSchema.optional());

// Largo antes que complejidad (NIST 800-63B). 8 como mínimo: muchos usuarios escriben desde el celular.
export const PASSWORD_MIN_LENGTH = 8;
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Mínimo ${PASSWORD_MIN_LENGTH} caracteres`)
  .max(128, 'Máximo 128 caracteres');

export const personNameSchema = z.string().trim().min(2, 'Mínimo 2 letras').max(100);

// ---------- Requests ----------

export const registerSchema = z.object({
  firstName: personNameSchema,
  lastName: personNameSchema,
  phone: phoneSchema,
  email: optionalEmailSchema,
  password: passwordSchema,
});
export type RegisterInput = z.output<typeof registerSchema>;

export const loginSchema = z.object({
  /** Celular o correo. */
  identifier: z.string().trim().min(1, 'Ingresa tu celular o correo').max(255),
  // En el login no se validan reglas de largo: solo que venga algo.
  password: z.string().min(1, 'Ingresa tu contraseña').max(128),
});
export type LoginInput = z.output<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  /** Celular o correo. El enlace siempre va al correo de la cuenta. */
  identifier: z.string().trim().min(1, 'Ingresa tu celular o correo').max(255),
});
export type ForgotPasswordInput = z.output<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(128),
  password: passwordSchema,
});
export type ResetPasswordInput = z.output<typeof resetPasswordSchema>;

export const changeEmailSchema = z.object({
  email: emailSchema,
  currentPassword: z.string().min(1, 'Ingresa tu contraseña').max(128),
});
export type ChangeEmailInput = z.output<typeof changeEmailSchema>;

export const userIdSchema = z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER);

export const adminUserStatusSchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED'], 'Estado inválido') });
export type AdminUserStatusInput = z.output<typeof adminUserStatusSchema>;

export const adminUserRoleSchema = z.object({
  role: z.enum(['USER', 'MODERATOR', 'ADMIN'], 'Elige un rol'),
  /** La del administrador que hace el cambio. */
  currentPassword: z.string().min(1, 'Ingresa tu contraseña').max(128),
});
export type AdminUserRoleInput = z.output<typeof adminUserRoleSchema>;

/** Registro asistido: sin contraseña, la crea la persona con el enlace que recibe. */
export const adminCreateUserSchema = z.object({
  firstName: personNameSchema,
  lastName: personNameSchema,
  phone: phoneSchema,
});
export type AdminCreateUserInput = z.output<typeof adminCreateUserSchema>;

/** Filtros del panel admin: los inválidos se ignoran. */
export const adminUserListQuerySchema = z.object({
  status: z
    .enum(['ACTIVE', 'SUSPENDED'])
    .optional()
    .catch(undefined),
  role: z
    .enum(['USER', 'MODERATOR', 'ADMIN'])
    .optional()
    .catch(undefined),
  /** Nombre, celular o correo. */
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .catch(undefined)
    .transform((v) => v || undefined),
  page: z.coerce.number().int().min(1).catch(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).catch(DEFAULT_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
export type AdminUserListQuery = z.output<typeof adminUserListQuerySchema>;

// ---------- Responses ----------

export type SessionUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string | null;
  /** E.164: +519XXXXXXXX */
  phone: string;
  role: UserRole;
  /** Ruta de la foto en la API (`/media/{id}`); en la web va detrás de `/api`. */
  avatarUrl: string | null;
  districtUbigeo: string | null;
};

export type MeResponse = {
  user: SessionUser;
};

/** Fila de /admin/users. */
export type AdminUserRow = {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string | null;
  role: UserRole;
  status: UserStatus;
  postsCount: number;
  createdAt: string;
  lastLoginAt: string | null;
};
export type AdminUserListResponse = Paginated<AdminUserRow>;

export type PasswordLinkResponse = { url: string; expiresAt: string };

/** Cuenta creada por un administrador y el enlace para que su dueño ponga la contraseña. */
export type AdminCreateUserResponse = { user: Pick<AdminUserRow, 'id' | 'firstName' | 'lastName' | 'phone'>; link: PasswordLinkResponse };
