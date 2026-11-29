'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Snackbar from '@mui/material/Snackbar';
import Step from '@mui/material/Step';
import StepButton from '@mui/material/StepButton';
import Stepper from '@mui/material/Stepper';
import Typography from '@mui/material/Typography';
import VisibilityIcon from '@mui/icons-material/Visibility';
import Link from '@/components/ui/Link';
import { type MyProfileResponse, profileCompletion } from '@jobs/contracts';
import { routes } from '@/config/routes';
import { useOwnProfile } from '../hooks/useOwnProfile';
import CompletionCard from './CompletionCard';
import AboutStep from './steps/AboutStep';
import PortfolioStep from './steps/PortfolioStep';
import SkillsStep from './steps/SkillsStep';
import TradesStep from './steps/TradesStep';

const STEPS = ['Oficios', 'Lo que sabes', 'Sobre ti', 'Mis trabajos'] as const;

/** Paso con el que conviene empezar: el primero que falta (o el primero si está todo). */
function firstPendingStep(p: MyProfileResponse): number {
  if (p.trades.length === 0) return 0;
  if (p.skills.length < 3) return 1;
  if (!p.avatar || !p.districtUbigeo) return 2;
  if (p.portfolio.length === 0) return 3;
  return 0;
}

/**
 * Perfil de trabajo guiado ("CV sin papeles"): 4 pasos cortos con lenguaje simple.
 * Cada paso se guarda al pasar al siguiente; se puede volver a cualquiera tocando su nombre.
 */
export default function ProfileEditor({ initial }: { initial: MyProfileResponse }) {
  const router = useRouter();
  const [profile, apply] = useOwnProfile(initial);
  const [step, setStep] = useState(() => firstPendingStep(initial));
  const [toast, setToast] = useState<string | null>(null);
  const completion = profileCompletion(profile);

  const goTo = (index: number) => {
    setStep(index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saved = (next: MyProfileResponse) => {
    apply(next);
    if (step === STEPS.length - 1) {
      // Al terminar se muestra el perfil tal como lo ven los clientes.
      router.push(`${routes.publicProfile(next.id)}?done=1`);
      return;
    }
    setToast('Guardado');
    goTo(step + 1);
  };

  const updated = (next: MyProfileResponse) => {
    apply(next);
    setToast('Guardado');
  };

  return (
    <>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.5rem' } }}>
          Mi perfil de trabajo
        </Typography>
        <Button component={Link} href={routes.publicProfile(profile.id)} variant="outlined" color="secondary" startIcon={<VisibilityIcon />}>
          Ver mi perfil público
        </Button>
      </Box>
      <Typography sx={{ color: 'text.secondary', mt: 0.5, maxWidth: 640 }}>
        Tu “CV” sin papeles: tus oficios, lo que sabes hacer y fotos de tus obras. Lo llenas en unos minutos desde el celular.
      </Typography>

      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ p: { xs: 2, sm: 3 } }}>
            <Stepper nonLinear activeStep={step} alternativeLabel sx={{ mb: 4 }}>
              {STEPS.map((label, index) => (
                <Step key={label} completed={stepDone(profile, index)}>
                  <StepButton onClick={() => goTo(index)}>
                    <Box component="span" sx={{ display: { xs: index === step ? 'inline' : 'none', sm: 'inline' } }}>
                      {label}
                    </Box>
                  </StepButton>
                </Step>
              ))}
            </Stepper>

            {/* Un paso a la vez: al volver a uno, su formulario parte de lo último guardado. */}
            {step === 0 && <TradesStep profile={profile} onSaved={saved} />}
            {step === 1 && <SkillsStep profile={profile} onSaved={saved} onBack={() => goTo(0)} />}
            {step === 2 && <AboutStep profile={profile} onSaved={saved} onUpdated={updated} onBack={() => goTo(1)} />}
            {step === 3 && <PortfolioStep profile={profile} onSaved={saved} onUpdated={updated} onBack={() => goTo(2)} />}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Box sx={{ position: { md: 'sticky' }, top: { md: 96 } }}>
            <CompletionCard completion={completion} />
            {profile.trades.length === 0 && (
              <Alert severity="info" sx={{ mt: 2 }}>
                ¿Solo buscas personal para tu obra? No necesitas llenar esto: publica tu aviso directamente.
              </Alert>
            )}
          </Box>
        </Grid>
      </Grid>

      <Snackbar
        open={!!toast}
        autoHideDuration={2500}
        onClose={() => setToast(null)}
        message={toast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </>
  );
}

function stepDone(p: MyProfileResponse, index: number): boolean {
  switch (index) {
    case 0:
      return p.trades.length > 0;
    case 1:
      return p.skills.length >= 3;
    case 2:
      return !!p.avatar && !!p.districtUbigeo;
    default:
      return p.portfolio.length > 0;
  }
}
