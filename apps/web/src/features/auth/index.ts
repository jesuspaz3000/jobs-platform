// Feature auth: registro, ingreso, sesión en el navegador y redirecciones.
// En el servidor usar '@/features/auth/api/auth.server' (getServerMe).
export { authApi } from './api/auth.api';
export { default as ForgotPasswordForm } from './components/ForgotPasswordForm';
export { default as LogoutDialog } from './components/LogoutDialog';
export { default as LoginForm } from './components/LoginForm';
export { default as PasswordField } from './components/PasswordField';
export { default as RegisterForm } from './components/RegisterForm';
export { default as ResetPasswordForm } from './components/ResetPasswordForm';
export { default as UserMenu } from './components/UserMenu';
export { initials } from '@/lib/person';
export { useLogout } from './hooks/useLogout';
export { afterLoginPath, afterRegisterPath, safeNext, withNext } from './redirect';
export { AuthStoreProvider, useAuthStore, type AuthStatus } from './store';
