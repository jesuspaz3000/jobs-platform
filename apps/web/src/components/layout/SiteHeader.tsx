'use client';

import { useState } from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import MenuIcon from '@mui/icons-material/Menu';
import AddIcon from '@mui/icons-material/Add';
import { isStaff } from '@jobs/contracts';
import BrandLogo from '@/components/ui/BrandLogo';
import ColorModeToggle from '@/components/ui/ColorModeToggle';
import Link from '@/components/ui/Link';
import { routes } from '@/config/routes';
import { LogoutDialog, UserMenu, useAuthStore } from '@/features/auth';
import { NotificationBell } from '@/features/notifications';
import { RegionChip } from '@/features/region';
import { useUiStore } from '@/stores/UiStoreProvider';

const NAV = [
  { label: 'Trabajos', href: routes.posts },
  { label: 'Trabajadores', href: routes.workers },
  { label: 'Oficios', href: '/#trades' },
  { label: 'Cómo funciona', href: '/#how-it-works' },
];

/**
 * Links a una sección de la landing (/#trades). Si ya estamos en la landing, desliza hasta la
 * sección en cada click: el router no hace nada cuando la URL no cambia (p. ej. un segundo click
 * en "Oficios" después de subir con el scroll). Desde otra página, el link navega normalmente.
 */
function scrollToSection(event: React.MouseEvent, href: string, delay = 0) {
  const hash = href.split('#')[1];
  if (!hash || window.location.pathname !== '/') return;
  const target = document.getElementById(hash);
  if (!target) return;
  event.preventDefault();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // delay: desde el menú móvil se espera a que se cierre (mientras está abierto bloquea el scroll).
  setTimeout(() => target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }), delay);
  if (window.location.hash !== `#${hash}`) window.history.replaceState(window.history.state, '', `#${hash}`);
}

// Barra superior de las páginas públicas (landing, listado de avisos).
export default function SiteHeader() {
  const open = useUiStore((s) => s.mobileNavOpen);
  const setOpen = useUiStore((s) => s.setMobileNavOpen);
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <AppBar position="sticky" sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ minHeight: { xs: 64, md: 72 }, gap: 2 }}>
          <BrandLogo />
          {/* Zona elegida: en pantallas anchas va en la barra; en móvil está en el hero y en el menú. */}
          <Box sx={{ display: { xs: 'none', lg: 'block' } }}>
            <RegionChip />
          </Box>
          <Box sx={{ flexGrow: 1 }} />

          <Stack direction="row" spacing={0.5} sx={{ display: { xs: 'none', md: 'flex' } }}>
            {NAV.map((item) => (
              <Button
                key={item.href}
                component={Link}
                href={item.href}
                color="inherit"
                onClick={(e) => scrollToSection(e, item.href)}
                // Los de la landing, solo si hay espacio (en el menú del celular están todos).
                sx={{ whiteSpace: 'nowrap', ...(item.href.startsWith('/#') && { display: { md: 'none', lg: 'inline-flex' } }) }}
              >
                {item.label}
              </Button>
            ))}
          </Stack>

          <ColorModeToggle />

          <Stack direction="row" spacing={1} sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
            {status === 'anonymous' && (
              <Button component={Link} href={routes.login} variant="outlined" color="secondary">
                Ingresar
              </Button>
            )}
            <Button component={Link} href={routes.newPost} variant="contained" startIcon={<AddIcon />} sx={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              Publicar aviso
            </Button>
          </Stack>

          {/* La sesión ya viene del servidor: el primer HTML sale con el avatar o con "Ingresar". */}
          {status === 'authenticated' && user && (
            <>
              <NotificationBell />
              <UserMenu user={user} />
            </>
          )}

          <IconButton aria-label="Abrir menú" onClick={() => setOpen(true)} sx={{ display: { xs: 'inline-flex', md: 'none' } }}>
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </Container>

      <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
        <Box sx={{ width: 280, p: 2 }} role="presentation" onClick={() => setOpen(false)}>
          <BrandLogo />
          <Box sx={{ mt: 2 }}>
            <RegionChip />
          </Box>
          <List sx={{ mt: 1 }}>
            {NAV.map((item) => (
              <ListItemButton key={item.href} component={Link} href={item.href} onClick={(e) => scrollToSection(e, item.href, 300)}>
                <ListItemText primary={item.label} />
              </ListItemButton>
            ))}
          </List>
          <Divider sx={{ my: 1 }} />
          <Stack spacing={1.5} sx={{ mt: 2 }}>
            <Button component={Link} href={routes.newPost} variant="contained" startIcon={<AddIcon />} fullWidth>
              Publicar aviso
            </Button>
            {status === 'authenticated' && user ? (
              <>
                <Button component={Link} href={routes.account} variant="outlined" color="secondary" fullWidth>
                  Mi cuenta
                </Button>
                {isStaff(user.role) && (
                  <Button component={Link} href={routes.admin.home} color="inherit" fullWidth>
                    Panel admin
                  </Button>
                )}
                <Button color="inherit" fullWidth onClick={() => setConfirmOpen(true)}>
                  Salir
                </Button>
              </>
            ) : (
              <>
                <Button component={Link} href={routes.login} variant="outlined" color="secondary" fullWidth>
                  Ingresar
                </Button>
                <Button component={Link} href={routes.register} color="inherit" fullWidth>
                  Crear cuenta gratis
                </Button>
              </>
            )}
          </Stack>
        </Box>
      </Drawer>
      <LogoutDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} />
    </AppBar>
  );
}
