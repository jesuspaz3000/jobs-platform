'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import EditIcon from '@mui/icons-material/Edit';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import HandymanIcon from '@mui/icons-material/Handyman';
import PlaceIcon from '@mui/icons-material/Place';
import {
  experienceLabel,
  MAX_PORTFOLIO_ITEMS,
  payLabel,
  type MyProfileResponse,
  type PortfolioItemResponse,
  profileCompletion,
  type PublicProfileResponse,
} from '@jobs/contracts';
import WhatsAppButton from '@/components/contact/WhatsAppButton';
import HazardStripe from '@/components/ui/HazardStripe';
import ShareButton from '@/components/ui/ShareButton';
import TextLink from '@/components/ui/TextLink';
import { DEFAULT_TRADE_ICON, TRADE_ICONS } from '@/components/ui/trade-icons';
import { routes } from '@/config/routes';
import { APP_NAME } from '@/config/site';
import { initials } from '@/lib/person';
import { mediaSrc } from '@/lib/media';
import { profileApi } from '../../api/profile.api';
import { useOwnProfile } from '../../hooks/useOwnProfile';
import DeleteWorkDialog from '../DeleteWorkDialog';
import EditSectionDialog from '../EditSectionDialog';
import AboutStep from '../steps/AboutStep';
import SkillsStep from '../steps/SkillsStep';
import TradesStep from '../steps/TradesStep';
import WorkDialog from '../WorkDialog';
import WorkGallery from './WorkGallery';

/** "noviembre de 2026" (hora de Lima: igual en el servidor y en el navegador). */
const monthYear = (iso: string) => new Date(iso).toLocaleDateString('es-PE', { month: 'long', year: 'numeric', timeZone: 'America/Lima' });

/** El perfil público tal como quedará con lo que el dueño acaba de guardar. */
const toPublic = (base: PublicProfileResponse, mine: MyProfileResponse): PublicProfileResponse => ({
  ...base,
  firstName: mine.firstName,
  lastName: mine.lastName,
  avatar: mine.avatar,
  headline: mine.headline,
  bio: mine.bio,
  districtName: mine.districtName,
  isAvailable: mine.isAvailable,
  hasOwnTools: mine.hasOwnTools,
  hasWhatsapp: mine.showWhatsapp,
  skills: mine.skills,
  trades: mine.trades,
  portfolio: mine.portfolio,
});

type Props = {
  profile: PublicProfileResponse;
  /** Perfil editable: solo llega cuando el que mira es el dueño. */
  editable?: MyProfileResponse | null;
};

/** Perfil público: lo que ve un cliente. El dueño además lo edita ahí mismo, parte por parte. */
export default function PublicProfileView({ profile, editable }: Props) {
  return editable ? <OwnerProfileView base={profile} initial={editable} /> : <ProfileBody profile={profile} />;
}

type SectionDialog = 'about' | 'trades' | 'skills' | null;

function OwnerProfileView({ base, initial }: { base: PublicProfileResponse; initial: MyProfileResponse }) {
  const router = useRouter();
  const justFinished = useSearchParams().get('done') === '1';
  const [mine, apply] = useOwnProfile(initial);
  const [section, setSection] = useState<SectionDialog>(null);
  const [work, setWork] = useState<{ open: boolean; work: PortfolioItemResponse | null }>({ open: false, work: null });
  const [toDelete, setToDelete] = useState<PortfolioItemResponse | null>(null);
  const [preview, setPreview] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const completion = profileCompletion(mine);
  const pending = completion.steps.filter((s) => !s.done);

  /** Guardó algo: se ve al instante; el refresh trae provincia y vista previa del link actualizadas. */
  const updated = (next: MyProfileResponse, message = 'Guardado') => {
    apply(next);
    setToast(message);
    router.refresh();
  };
  const saved = (next: MyProfileResponse) => {
    updated(next);
    setSection(null);
  };
  const close = () => setSection(null);

  return (
    <>
      <Alert severity={justFinished ? 'success' : 'info'} sx={{ mb: 3, '& .MuiAlert-message': { width: '100%' } }}>
        <AlertTitle>{justFinished ? '¡Tu perfil está listo!' : 'Este es tu perfil'}</AlertTitle>
        {preview
          ? 'Así lo ven los clientes. Desactiva “Ver como cliente” para seguir editando.'
          : 'Toca “Editar” en cada parte para cambiarla. Lo que guardes se ve al instante. Comparte el link por WhatsApp o Facebook.'}
        {pending.length > 0 && (
          <Box sx={{ mt: 1 }}>
            Te falta: {pending.map((s) => s.label.toLowerCase()).join(', ')}.{' '}
            <TextLink href={routes.profile} sx={{ fontWeight: 600, color: 'inherit' }}>
              Completar paso a paso
            </TextLink>
          </Box>
        )}
        <FormControlLabel
          control={<Switch checked={preview} onChange={(e) => setPreview(e.target.checked)} />}
          label="Ver como cliente"
          sx={{ mt: 1, display: 'flex', width: 'fit-content' }}
        />
      </Alert>

      <ProfileBody
        profile={toPublic(base, mine)}
        edit={
          preview
            ? undefined
            : {
                onAbout: () => setSection('about'),
                onTrades: () => setSection('trades'),
                onSkills: () => setSection('skills'),
                gallery: {
                  onEdit: (w) => setWork({ open: true, work: w }),
                  onDelete: setToDelete,
                  onAdd: mine.portfolio.length < MAX_PORTFOLIO_ITEMS ? () => setWork({ open: true, work: null }) : undefined,
                },
              }
        }
      />

      <EditSectionDialog open={section === 'about'} onClose={close} label="Editar mi información">
        <AboutStep profile={mine} onSaved={saved} onUpdated={(next) => updated(next, 'Foto guardada')} onBack={close} inDialog />
      </EditSectionDialog>
      <EditSectionDialog open={section === 'trades'} onClose={close} label="Editar mis oficios" maxWidth="md">
        <TradesStep profile={mine} onSaved={saved} onBack={close} inDialog />
      </EditSectionDialog>
      <EditSectionDialog open={section === 'skills'} onClose={close} label="Editar lo que sé hacer">
        <SkillsStep profile={mine} onSaved={saved} onBack={close} inDialog />
      </EditSectionDialog>

      <WorkDialog
        open={work.open}
        work={work.work}
        profile={mine}
        onClose={() => setWork({ open: false, work: null })}
        onSaved={(next) => updated(next, 'Trabajo guardado')}
      />
      <DeleteWorkDialog work={toDelete} onClose={() => setToDelete(null)} onDeleted={(next) => updated(next, 'Trabajo borrado')} />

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

type EditActions = {
  onAbout: () => void;
  onTrades: () => void;
  onSkills: () => void;
  gallery: React.ComponentProps<typeof WorkGallery>['owner'];
};

function EditButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button size="small" variant="outlined" color="secondary" startIcon={<EditIcon />} onClick={onClick} aria-label={label}>
      Editar
    </Button>
  );
}

function Section({ title, onEdit, children }: { title: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <Box component="section" sx={{ mt: 5 }}>
      <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        <Typography variant="h5" component="h2">
          {title}
        </Typography>
        {onEdit && <EditButton onClick={onEdit} label={`Editar ${title.toLowerCase()}`} />}
      </Box>
      {children}
    </Box>
  );
}

/** Lo que falta llenar (solo lo ve el dueño mientras edita). */
function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ p: 2.5, border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 2, color: 'text.secondary' }}>
      {children}
    </Box>
  );
}

function ProfileBody({ profile, edit }: { profile: PublicProfileResponse; edit?: EditActions }) {
  const fullName = `${profile.firstName} ${profile.lastName}`;
  const place = [profile.districtName, profile.provinceName].filter(Boolean).join(', ');
  const path = routes.publicProfile(profile.id);
  const shareText = profile.headline ? `${fullName}: ${profile.headline}` : `${fullName} en ${APP_NAME}`;

  return (
    <>
      {/* Cabecera */}
      <Card sx={{ overflow: 'hidden', position: 'relative' }}>
        <HazardStripe height={8} />
        {edit && (
          <Box sx={{ position: 'absolute', top: 20, right: 16, zIndex: 1 }}>
            <EditButton onClick={edit.onAbout} label="Editar mi información" />
          </Box>
        )}
        <Box sx={{ p: { xs: 2.5, md: 4 } }}>
          <Grid container spacing={3} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 'grow' }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 2, sm: 3 }} sx={{ alignItems: { sm: 'center' } }}>
                <Avatar
                  src={mediaSrc(profile.avatar?.url)}
                  alt={fullName}
                  sx={{
                    width: { xs: 104, md: 128 },
                    height: { xs: 104, md: 128 },
                    fontSize: 40,
                    fontWeight: 700,
                    bgcolor: 'primary.main',
                    color: 'primary.contrastText',
                    border: 4,
                    borderColor: 'background.paper',
                    boxShadow: 3,
                  }}
                >
                  {initials(profile)}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="h3" component="h1" sx={{ fontSize: { xs: '2rem', md: '2.6rem' }, lineHeight: 1.05 }}>
                    {fullName}
                  </Typography>
                  {profile.headline ? (
                    <Typography sx={{ mt: 0.75, fontSize: '1.15rem', color: 'text.secondary' }}>{profile.headline}</Typography>
                  ) : (
                    edit && (
                      <Typography sx={{ mt: 0.75, color: 'text.secondary', fontStyle: 'italic' }}>
                        Agrega una frase que te presente (toca Editar).
                      </Typography>
                    )
                  )}
                  <Stack direction="row" useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1 }}>
                    <Chip
                      icon={<EventAvailableIcon />}
                      label={profile.isAvailable ? 'Disponible para trabajar' : 'Con trabajo por ahora'}
                      color={profile.isAvailable ? 'success' : 'default'}
                      variant={profile.isAvailable ? 'filled' : 'outlined'}
                    />
                    {profile.hasOwnTools && <Chip icon={<HandymanIcon />} label="Herramientas propias" variant="outlined" />}
                    {place && <Chip icon={<PlaceIcon />} label={place} variant="outlined" />}
                  </Stack>
                </Box>
              </Stack>
            </Grid>
            <Grid size={{ xs: 12, md: 'auto' }}>
              <Stack spacing={1.5} sx={{ minWidth: { md: 260 }, mt: { md: edit ? 5 : 0 } }}>
                {profile.hasWhatsapp ? (
                  <WhatsAppButton
                    request={() => profileApi.contact(profile.id)}
                    text={`Hola ${profile.firstName}, vi tu perfil en ${APP_NAME} y quisiera consultarte por un trabajo.`}
                    next={path}
                  />
                ) : (
                  <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: { md: 'right' } }}>
                    {edit
                      ? 'Tu WhatsApp está oculto. Actívalo en Editar para que te escriban.'
                      : profile.ad
                        ? 'No muestra su WhatsApp aquí: contáctalo desde su aviso.'
                        : 'No muestra su WhatsApp.'}
                  </Typography>
                )}
                {profile.ad && (
                  <Box sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 2, maxWidth: { md: 320 } }}>
                    <Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                      {profile.ad.title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      {payLabel(profile.ad)} ·{' '}
                      <TextLink href={routes.post(profile.ad.id)} sx={{ fontWeight: 600 }}>
                        Ver su aviso
                      </TextLink>
                    </Typography>
                  </Box>
                )}
                <ShareButton title={fullName} text={shareText} path={path} label="Compartir perfil" variant="outlined" color="secondary" />
              </Stack>
            </Grid>
          </Grid>
        </Box>
      </Card>

      {(profile.trades.length > 0 || edit) && (
        <Section title="Oficios" onEdit={edit?.onTrades}>
          {profile.trades.length > 0 ? (
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' } }}>
              {profile.trades.map((t) => (
                <Card key={t.slug} sx={{ p: 2, display: 'flex', gap: 1.5, alignItems: 'center' }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      flexShrink: 0,
                      borderRadius: 1.5,
                      display: 'grid',
                      placeItems: 'center',
                      bgcolor: 'primary.main',
                      color: 'primary.contrastText',
                    }}
                  >
                    {TRADE_ICONS[t.slug] ?? DEFAULT_TRADE_ICON}
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>{t.name}</Typography>
                    {experienceLabel(t.yearsExperience) && (
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                        {experienceLabel(t.yearsExperience)} de experiencia
                      </Typography>
                    )}
                  </Box>
                </Card>
              ))}
            </Box>
          ) : (
            <EmptyHint>Aún no eliges tus oficios. Así te encuentran los que buscan personal.</EmptyHint>
          )}
        </Section>
      )}

      {(profile.skills.length > 0 || edit) && (
        <Section title="Sabe hacer" onEdit={edit?.onSkills}>
          {profile.skills.length > 0 ? (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {profile.skills.map((skill) => (
                <Chip key={skill} label={skill} variant="outlined" sx={{ height: 36, fontSize: '0.95rem' }} />
              ))}
            </Box>
          ) : (
            <EmptyHint>Marca las tareas que dominas: tarrajeo, encofrado, instalaciones…</EmptyHint>
          )}
        </Section>
      )}

      {(profile.bio || edit) && (
        <Section title="Sobre mí" onEdit={edit?.onAbout}>
          {profile.bio ? (
            <Typography sx={{ whiteSpace: 'pre-line', maxWidth: 760 }}>{profile.bio}</Typography>
          ) : (
            <EmptyHint>Cuenta en pocas líneas cómo trabajas: si tienes cuadrilla, qué obras haces, si cumples plazos (opcional).</EmptyHint>
          )}
        </Section>
      )}

      <Section title={`Trabajos realizados${profile.portfolio.length ? ` (${profile.portfolio.length})` : ''}`}>
        {profile.portfolio.length > 0 || edit ? (
          <WorkGallery works={profile.portfolio} owner={edit?.gallery} />
        ) : (
          <EmptyHint>Todavía no subió fotos de sus trabajos.</EmptyHint>
        )}
      </Section>

      <Typography variant="body2" sx={{ mt: 5, color: 'text.secondary' }}>
        En {APP_NAME} desde {monthYear(profile.memberSince)}.
      </Typography>
    </>
  );
}
