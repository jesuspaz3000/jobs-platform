'use client';

import { useLayoutEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import {
  type AdminCreateUserResponse,
  type AdminUserListResponse,
  type AdminUserRow,
  USER_ROLES,
  USER_STATUSES,
  type UserStatus,
} from '@jobs/contracts';
import DataTable, { type Column } from '@/components/data-table/DataTable';
import TableFilterSelect from '@/components/data-table/TableFilterSelect';
import TableSearch from '@/components/data-table/TableSearch';
import TextLink from '@/components/ui/TextLink';
import { routes } from '@/config/routes';
import { useAuthStore } from '@/features/auth';
import { ApiError } from '@/lib/http';
import { adminUsersApi } from '../api/users.api';
import { dayLabel, phoneLabel } from '../lib/format';
import CreateUserDialog from './CreateUserDialog';
import PasswordLinkDialog from './PasswordLinkDialog';
import RoleDialog from './RoleDialog';
import UserActions from './UserActions';

/** Buscar usuarios, suspender o reactivar cuentas, asignar roles y ayudar a registrarse o recuperar la contraseña. */
export default function AdminUsers({ data }: { data: AdminUserListResponse }) {
  const router = useRouter();
  const me = useAuthStore((s) => s.user);
  const [target, setTarget] = useState<{ user: AdminUserRow; status: UserStatus } | null>(null);
  const [linkUser, setLinkUser] = useState<AdminUserRow | null>(null);
  const [roleUser, setRoleUser] = useState<AdminUserRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<AdminCreateUserResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suspending = target?.status === 'SUSPENDED';

  // Next conserva la página oculta al navegar: al volver no debe quedar un diálogo (ni un enlace) abierto.
  useLayoutEffect(
    () => () => {
      setTarget(null);
      setLinkUser(null);
      setRoleUser(null);
      setCreating(false);
      setCreated(null);
    },
    [],
  );

  const closeConfirm = () => {
    setTarget(null);
    setError(null);
  };

  const confirm = async () => {
    if (!target) return;
    setSaving(true);
    setError(null);
    try {
      await adminUsersApi.setStatus(target.user.id, target.status);
      setTarget(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo actualizar la cuenta.');
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<AdminUserRow>[] = [
    {
      key: 'name',
      header: 'Usuario',
      render: (user) => (
        <>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            {/* No se ve el perfil de una cuenta suspendida ni el de quien aún no ingresa. */}
            {user.status === 'ACTIVE' && user.lastLoginAt ? (
              <TextLink href={routes.publicProfile(user.id)} target="_blank" sx={{ fontWeight: 600, color: 'text.primary' }}>
                {user.firstName} {user.lastName}
              </TextLink>
            ) : (
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {user.firstName} {user.lastName}
              </Typography>
            )}
            {user.role !== 'USER' && <Chip size="small" label={USER_ROLES[user.role]} color={user.role === 'ADMIN' ? 'primary' : 'info'} />}
          </Stack>
        </>
      ),
    },
    {
      key: 'contact',
      header: 'Contacto',
      nowrap: true,
      render: (user) => (
        <>
          {phoneLabel(user.phone)}
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {user.email ?? 'Sin correo'}
          </Typography>
        </>
      ),
    },
    {
      key: 'posts',
      header: 'Avisos',
      render: (user) => (
        <>
          {user.postsCount > 0 ? (
            <TextLink href={`${routes.admin.posts}?q=${encodeURIComponent(user.phone)}`}>{user.postsCount}</TextLink>
          ) : (
            0
          )}
        </>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (user) => (
        <>
          <Chip size="small" label={USER_STATUSES[user.status]} color={user.status === 'ACTIVE' ? 'success' : 'error'} />
        </>
      ),
    },
    {
      key: 'created',
      header: 'Registro',
      render: (user) => dayLabel(user.createdAt),
    },
    {
      key: 'lastLogin',
      header: 'Último ingreso',
      render: (user) => (user.lastLoginAt ? dayLabel(user.lastLoginAt) : 'Aún no ingresa'),
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      nowrap: true,
      render: (user) => (
        <>
          {me && (
            <UserActions
              user={user}
              me={me}
              onRole={setRoleUser}
              onLink={setLinkUser}
              onStatus={(target, status) => setTarget({ user: target, status })}
            />
          )}
        </>
      ),
    },
  ];

  return (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-start' } }}>
        <div>
          <Typography variant="h3" component="h1" sx={{ fontSize: '2.2rem' }}>
            Usuarios
          </Typography>
          <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
            {data.total === 1 ? '1 usuario' : `${data.total} usuarios`}. Suspende cuentas que no cumplan las reglas o ayuda a quien olvidó
            su contraseña.
          </Typography>
        </div>
        {me?.role === 'ADMIN' && (
          <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setCreating(true)} sx={{ flexShrink: 0 }}>
            Registrar usuario
          </Button>
        )}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 3 }}>
        <TableSearch placeholder="Buscar por nombre, celular o correo" />
        <TableFilterSelect param="role" label="Rol" options={USER_ROLES} />
        <TableFilterSelect param="status" label="Estado" options={USER_STATUSES} />
      </Stack>

      <DataTable
        columns={columns}
        data={data}
        getRowId={(user) => user.id}
        emptyMessage="No hay usuarios con esos filtros."
        aria-label="Usuarios"
      />

      <Dialog open={!!target} onClose={saving ? undefined : closeConfirm} maxWidth="xs" fullWidth>
        <DialogTitle>{suspending ? '¿Suspender esta cuenta?' : '¿Reactivar esta cuenta?'}</DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <DialogContentText>
            {suspending
              ? `${target?.user.firstName} ${target?.user.lastName} no podrá ingresar, se cierran sus sesiones y sus avisos y perfil dejan de verse.`
              : `${target?.user.firstName} ${target?.user.lastName} podrá ingresar otra vez y sus avisos vigentes y perfil vuelven a verse.`}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={closeConfirm} disabled={saving} autoFocus>
            Cancelar
          </Button>
          <Button variant="contained" color={suspending ? 'error' : 'primary'} disabled={saving} onClick={() => void confirm()}>
            {saving ? 'Guardando…' : suspending ? 'Suspender' : 'Reactivar'}
          </Button>
        </DialogActions>
      </Dialog>

      {creating && (
        <CreateUserDialog
          onClose={() => setCreating(false)}
          onCreated={(response) => {
            setCreating(false);
            setCreated(response);
            router.refresh();
          }}
        />
      )}
      {created && <PasswordLinkDialog user={created.user} welcomeUrl={created.link.url} onClose={() => setCreated(null)} />}
      {roleUser && (
        <RoleDialog
          user={roleUser}
          onClose={() => setRoleUser(null)}
          onSaved={() => {
            setRoleUser(null);
            router.refresh();
          }}
        />
      )}
      {linkUser && <PasswordLinkDialog user={linkUser} onClose={() => setLinkUser(null)} />}
    </>
  );
}
