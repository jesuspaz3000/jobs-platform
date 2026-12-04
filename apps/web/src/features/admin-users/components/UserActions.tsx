'use client';

import type { ReactNode } from 'react';
import IconButton, { type IconButtonProps } from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import BlockIcon from '@mui/icons-material/Block';
import KeyIcon from '@mui/icons-material/Key';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import RestoreIcon from '@mui/icons-material/Restore';
import { type AdminUserRow, outranks, type SessionUser, type UserStatus } from '@jobs/contracts';

type Props = {
  user: AdminUserRow;
  /** Quien usa el panel. */
  me: SessionUser;
  onRole: (user: AdminUserRow) => void;
  onLink: (user: AdminUserRow) => void;
  onStatus: (user: AdminUserRow, status: UserStatus) => void;
};

/** Acciones de una fila: solo las que su rol permite (la API valida lo mismo). */
export default function UserActions({ user, me, onRole, onLink, onStatus }: Props) {
  const isAdmin = me.role === 'ADMIN';
  const active = user.status === 'ACTIVE';
  const canRole = isAdmin && user.id !== me.id && (active || user.role !== 'USER');
  const canManage = outranks(me.role, user.role);
  const name = `${user.firstName} ${user.lastName}`;

  const action = (label: string, icon: ReactNode, onClick: () => void, color?: IconButtonProps['color']) => (
    <Tooltip title={label}>
      <IconButton size="small" color={color} aria-label={`${label}: ${name}`} onClick={onClick}>
        {icon}
      </IconButton>
    </Tooltip>
  );

  return (
    <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
      {canRole && action('Cambiar rol', <ManageAccountsIcon fontSize="small" />, () => onRole(user))}
      {canManage && isAdmin && active && action('Enlace de contraseña', <KeyIcon fontSize="small" />, () => onLink(user))}
      {canManage && active && action('Suspender', <BlockIcon fontSize="small" />, () => onStatus(user, 'SUSPENDED'), 'error')}
      {canManage && !active && action('Reactivar', <RestoreIcon fontSize="small" />, () => onStatus(user, 'ACTIVE'), 'success')}
    </Stack>
  );
}
