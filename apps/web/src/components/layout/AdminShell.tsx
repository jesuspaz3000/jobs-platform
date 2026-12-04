'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import LogoutIcon from '@mui/icons-material/Logout';
import { type SessionUser, USER_ROLES } from '@jobs/contracts';
import { LogoutDialog, initials } from '@/features/auth';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import CampaignIcon from '@mui/icons-material/Campaign';
import ConstructionIcon from '@mui/icons-material/Construction';
import DashboardIcon from '@mui/icons-material/Dashboard';
import GroupIcon from '@mui/icons-material/Group';
import MenuIcon from '@mui/icons-material/Menu';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import BrandLogo from '@/components/ui/BrandLogo';
import ColorModeToggle from '@/components/ui/ColorModeToggle';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { mediaSrc } from '@/lib/media';
import { useUiStore } from '@/stores/UiStoreProvider';
import { brand } from '@/theme/palette';

const DRAWER_WIDTH = 260;

const NAV = [
  { label: 'Resumen', href: routes.admin.home, icon: <DashboardIcon /> },
  { label: 'Avisos', href: routes.admin.posts, icon: <CampaignIcon /> },
  { label: 'Usuarios', href: routes.admin.users, icon: <GroupIcon /> },
  { label: 'Oficios', href: routes.admin.trades, icon: <ConstructionIcon />, adminOnly: true },
];

// Estructura del panel administrativo: menú lateral fijo en escritorio, deslizable en móvil.
export default function AdminShell({ children, user }: { children: React.ReactNode; user: SessionUser }) {
  const pathname = usePathname();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const mobileOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileOpen = useUiStore((s) => s.setMobileNavOpen);

  const isActive = (href: string) =>
    href === routes.admin.home ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: brand.asphalt, color: 'grey.300' }}>
      <Box sx={{ p: 2.5 }}>
        <BrandLogo inverted />
        <Typography variant="overline" component="p" sx={{ mt: 1, color: 'primary.main' }}>
          Panel administrativo
        </Typography>
      </Box>
      <List sx={{ px: 1.5 }} onClick={() => setMobileOpen(false)}>
        {NAV.filter((item) => !item.adminOnly || user.role === 'ADMIN').map((item) => {
          const active = isActive(item.href);
          return (
            <ListItemButton
              key={item.href}
              component={Link}
              href={item.href}
              selected={active}
              sx={{
                borderRadius: 1.5,
                mb: 0.5,
                '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'primary.main', color: 'primary.contrastText' },
                '&.Mui-selected .MuiListItemIcon-root': { color: 'primary.contrastText' },
              }}
            >
              <ListItemIcon sx={{ color: 'grey.500', minWidth: 40 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          );
        })}
      </List>
      <Box sx={{ mt: 'auto', p: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <ListItemButton component={Link} href={routes.home} sx={{ borderRadius: 1.5 }}>
          <ListItemIcon sx={{ color: 'grey.500', minWidth: 40 }}>
            <OpenInNewIcon />
          </ListItemIcon>
          <ListItemText primary="Ver sitio público" />
        </ListItemButton>
        {/* El menú lateral siempre es oscuro: el ícono va en gris claro en ambos modos. */}
        <ColorModeToggle sx={{ color: 'grey.400', display: { xs: 'none', md: 'inline-flex' } }} />
      </Box>
      {/* Usuario con sesión + salir */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5, borderTop: 1, borderColor: 'rgba(255,255,255,0.08)' }}>
        <Avatar src={mediaSrc(user.avatarUrl)} sx={{ width: 36, height: 36, bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 700 }}>
          {initials(user)}
        </Avatar>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography noWrap sx={{ color: 'common.white', fontWeight: 600, lineHeight: 1.2 }}>
            {user.firstName} {user.lastName}
          </Typography>
          <Typography variant="caption" sx={{ color: 'grey.500' }}>
            {USER_ROLES[user.role]}
          </Typography>
        </Box>
        <Tooltip title="Salir">
          <IconButton aria-label="Salir" onClick={() => setConfirmOpen(true)} sx={{ color: 'grey.400' }}>
            <LogoutIcon />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      <AppBar
        position="fixed"
        sx={{ display: { md: 'none' }, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar>
          <IconButton edge="start" aria-label="Abrir menú" onClick={() => setMobileOpen(true)} sx={{ mr: 1 }}>
            <MenuIcon />
          </IconButton>
          <BrandLogo />
          <Box sx={{ flexGrow: 1 }} />
          <ColorModeToggle />
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width: DRAWER_WIDTH, border: 0 } }}
        >
          {drawer}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: { xs: 2, md: 4 }, pt: { xs: 10, md: 4 } }}>
        {children}
      </Box>

      <LogoutDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} />
    </Box>
  );
}
