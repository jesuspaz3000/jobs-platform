'use client';

import { useState } from 'react';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import ListItemIcon from '@mui/material/ListItemIcon';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import CampaignIcon from '@mui/icons-material/Campaign';
import LogoutIcon from '@mui/icons-material/Logout';
import PersonIcon from '@mui/icons-material/Person';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { isStaff, type SessionUser } from '@jobs/contracts';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { initials } from '@/lib/person';
import { mediaSrc } from '@/lib/media';
import LogoutDialog from './LogoutDialog';


/** Avatar del usuario con su menú (Mi cuenta, Panel admin si corresponde, Salir). */
export default function UserMenu({ user }: { user: SessionUser }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const close = () => setAnchor(null);

  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label="Menú de tu cuenta"
        aria-haspopup="menu"
        sx={{ borderRadius: 6, p: 0.5, gap: 1 }}
      >
        <Avatar src={mediaSrc(user.avatarUrl)} sx={{ width: 36, height: 36, bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 700 }}>
          {initials(user)}
        </Avatar>
        <Typography sx={{ display: { xs: 'none', xl: 'block' }, fontWeight: 600 }}>{user.firstName}</Typography>
      </ButtonBase>

      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 220, mt: 1 } } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography sx={{ fontWeight: 700 }}>
            {user.firstName} {user.lastName}
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {user.phone.replace(/^\+51(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3')}
          </Typography>
        </Box>
        <Divider />
        <MenuItem component={Link} href={routes.account} onClick={close}>
          <ListItemIcon>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          Mi cuenta
        </MenuItem>
        <MenuItem component={Link} href={routes.publicProfile(user.id)} onClick={close}>
          <ListItemIcon>
            <VisibilityIcon fontSize="small" />
          </ListItemIcon>
          Mi perfil público
        </MenuItem>
        <MenuItem component={Link} href={routes.myPosts} onClick={close}>
          <ListItemIcon>
            <CampaignIcon fontSize="small" />
          </ListItemIcon>
          Mis avisos
        </MenuItem>
        {isStaff(user.role) && (
          <MenuItem component={Link} href={routes.admin.home} onClick={close}>
            <ListItemIcon>
              <AdminPanelSettingsIcon fontSize="small" />
            </ListItemIcon>
            Panel admin
          </MenuItem>
        )}
        <Divider />
        <MenuItem
          onClick={() => {
            close();
            setConfirmOpen(true);
          }}
        >
          <ListItemIcon>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          Salir
        </MenuItem>
      </Menu>
      <LogoutDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} />
    </>
  );
}
