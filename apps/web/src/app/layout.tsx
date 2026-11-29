import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import theme from '@/theme/theme';
import AppProviders from '@/components/providers/AppProviders';
import { APP_NAME, APP_URL } from '@/config/site';
import './globals.css';

const body = Barlow({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-body',
});

const heading = Barlow_Condensed({
  weight: ['600', '700', '800'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-heading',
});

export const metadata: Metadata = {
  // Base para las URLs absolutas de Open Graph (imagen del perfil al compartir el link).
  metadataBase: new URL(APP_URL),
  title: {
    default: `${APP_NAME} | Trabajo de construcción en el Perú`,
    template: `%s | ${APP_NAME}`,
  },
  description:
    'Publica que necesitas maestros, operarios, ayudantes, ingenieros o arquitectos, o avisa que estás disponible para trabajar. Empezamos en Camaná, Arequipa.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // suppressHydrationWarning (solo afecta a los atributos de ESTE elemento, no a sus hijos):
    // - <html>: InitColorSchemeScript agrega la clase light/dark antes de hidratar (guía MUI).
    // - <html>/<body>: extensiones del navegador (ColorZilla, traductores) inyectan atributos.
    // data-scroll-behavior="smooth": Next 16 desactiva el scroll suave durante los cambios de ruta
    // (sin esto, al navegar la página "se desliza" hasta arriba) y lo mantiene para los anclas (#trades).
    <html
      lang="es-PE"
      className={`${body.variable} ${heading.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        {/* Debe ir antes del contenido para evitar el parpadeo de tema en SSR */}
        <InitColorSchemeScript attribute="class" />
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <ThemeProvider theme={theme}>
            <CssBaseline />
            {/* AppProviders lee las cookies (sesión y zona) del request: va en Suspense. */}
            <Suspense>
              <AppProviders>{children}</AppProviders>
            </Suspense>
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
