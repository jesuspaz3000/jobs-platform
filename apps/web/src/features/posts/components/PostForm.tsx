'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EngineeringIcon from '@mui/icons-material/Engineering';
import ContactPageIcon from '@mui/icons-material/ContactPage';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import {
  type ContactMode,
  contactModeFor,
  MAX_POST_IMAGES,
  MAX_POST_TRADES,
  type MediaResponse,
  type PayPeriod,
  POST_DURATIONS,
  type PostDuration,
  postInputSchema,
  type PostResponse,
  type PostType,
  suggestedPayPeriod,
  TRADES,
  type TradeSlug,
} from '@jobs/contracts';
import DateField from '@/components/forms/DateField';
import DistrictField from '@/components/forms/DistrictField';
import PhotoPicker from '@/components/forms/PhotoPicker';
import { TRADE_ICONS } from '@/components/ui/trade-icons';
import { routes } from '@/config/routes';
import { useAuthStore } from '@/features/auth';
import { useRegionDistricts } from '@/features/region';
import { ApiError } from '@/lib/http';
import { postsApi } from '../api/posts.api';
import { limaDay, mentionsPhone } from '../lib/format';
import PayFields, { type ContractMode } from './PayFields';

type Values = {
  type: PostType;
  tradeSlugs: TradeSlug[];
  title: string;
  description: string;
  districtUbigeo: string | null;
  locationReference: string;
  workersNeeded: string;
  payPeriod: PayPeriod;
  payAmount: string;
  contractMode: ContractMode;
  startDate: string;
  duration: PostDuration | '';
  contactMode: ContactMode;
};

const TYPE_OPTIONS: { type: PostType; icon: React.ReactNode; title: string; text: string }[] = [
  {
    type: 'HIRING',
    icon: <PersonSearchIcon />,
    title: 'Necesito personal',
    text: 'Busco albañiles, maestros, técnicos o un profesional para mi obra.',
  },
  {
    type: 'AVAILABLE',
    icon: <EngineeringIcon />,
    title: 'Estoy disponible',
    text: 'Ofrezco mi trabajo: aviso que estoy libre para nuevas obras.',
  },
];

const CONTACT_OPTIONS: { mode: ContactMode; icon: React.ReactNode; title: string; text: string }[] = [
  {
    mode: 'WHATSAPP',
    icon: <WhatsAppIcon />,
    title: 'Por WhatsApp',
    text: 'Quien ingrese con su cuenta ve tu número y te escribe directo.',
  },
  {
    mode: 'INTEREST',
    icon: <ContactPageIcon />,
    title: 'Que me dejen sus datos',
    text: 'Tu número no se muestra. Ves quién está interesado y tú escribes a quien te convenza.',
  },
];

/** Opción grande para elegir con un toque. */
function Option({
  active,
  icon,
  title,
  text,
  onClick,
}: {
  active: boolean;
  icon: React.ReactNode;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      aria-pressed={active}
      sx={{
        position: 'relative',
        p: 2,
        gap: 1.5,
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        textAlign: 'left',
        borderRadius: 2,
        border: 2,
        borderColor: active ? 'primary.main' : 'divider',
        bgcolor: active ? 'action.selected' : 'transparent',
        '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main', outlineOffset: 2 },
      }}
    >
      <Box sx={{ color: active ? 'warning.main' : 'text.secondary', display: 'flex', '& svg': { fontSize: 32 } }}>{icon}</Box>
      <Box>
        <Typography sx={{ fontWeight: 700 }}>{title}</Typography>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {text}
        </Typography>
      </Box>
      {active && <CheckCircleIcon sx={{ position: 'absolute', top: 8, right: 8, fontSize: 20, color: 'primary.main' }} />}
    </ButtonBase>
  );
}

const DESCRIPTION_HINT: Record<PostType, string> = {
  HIRING: 'Ej.: Casa de 2 pisos, falta tarrajeo y contrapiso. Se trabaja de lunes a sábado de 7 a 5. Pago semanal.',
  AVAILABLE: 'Ej.: Albañil con 10 años de experiencia, tengo mis herramientas. Hago tarrajeo, contrapiso y asentado.',
};

const tradeName = (slug: TradeSlug) => TRADES.find((t) => t.slug === slug)?.name.split(' (')[0] ?? '';

function initialValues(
  post: PostResponse | undefined,
  type: PostType | undefined,
  districtUbigeo: string | null,
  contactMode: ContactMode,
): Values {
  if (post) {
    return {
      type: post.type,
      tradeSlugs: post.trades.map((t) => t.slug),
      title: post.title,
      description: post.description,
      districtUbigeo: post.districtUbigeo,
      locationReference: post.locationReference ?? '',
      workersNeeded: post.workersNeeded?.toString() ?? '',
      payPeriod: post.payPeriod,
      payAmount: post.payAmount?.toString() ?? '',
      contractMode: post.payPeriod === 'CONTRACT' && post.payAmount === null ? 'QUOTE' : 'ESTIMATE',
      startDate: post.startDate ?? '',
      duration: post.duration ?? '',
      contactMode: post.contactMode,
    };
  }
  return {
    type: type ?? 'HIRING',
    tradeSlugs: [],
    title: '',
    description: '',
    districtUbigeo,
    locationReference: '',
    workersNeeded: '1',
    payPeriod: 'CONTRACT',
    payAmount: '',
    contractMode: 'QUOTE',
    startDate: '',
    duration: '',
    contactMode,
  };
}

/** Número escrito por el usuario ("120", "120.50", "120,50"); vacío = null. */
const toNumber = (value: string) => (value.trim() === '' ? null : Number(value.replace(',', '.')));

function Section({ step, title, hint, children }: { step: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Card sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Box
          sx={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            fontWeight: 800,
          }}
        >
          {step}
        </Box>
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
      </Stack>
      {hint && (
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.75, ml: { sm: 5.5 } }}>
          {hint}
        </Typography>
      )}
      <Box sx={{ mt: 2.5 }}>{children}</Box>
    </Card>
  );
}

type Props = {
  /** Editar: el aviso actual. Sin esto, es un aviso nuevo. */
  post?: PostResponse;
  /** Tipo elegido desde el link (?type=HIRING). */
  initialType?: PostType;
  /** Aviso nuevo: según si muestra su WhatsApp en su perfil. */
  initialContactMode?: ContactMode;
};

/** Publicar o editar un aviso en una sola página, por partes numeradas. Pensado para el celular. */
export default function PostForm({ post, initialType, initialContactMode = 'WHATSAPP' }: Props) {
  const router = useRouter();
  const userDistrict = useAuthStore((s) => s.user?.districtUbigeo ?? null);
  const { items: districts } = useRegionDistricts();
  const [values, setValues] = useState<Values>(() => initialValues(post, initialType, userDistrict, initialContactMode));
  const [images, setImages] = useState<MediaResponse[]>(post?.images ?? []);
  const [uploading, setUploading] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Mientras no toque el pago, la modalidad sigue al oficio principal (sugerencia). Al editar, se respeta.
  const [payTouched, setPayTouched] = useState(!!post);
  const today = limaDay(new Date());

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const toggleTrade = (slug: TradeSlug) => {
    const next = values.tradeSlugs.includes(slug)
      ? values.tradeSlugs.filter((s) => s !== slug)
      : values.tradeSlugs.length >= MAX_POST_TRADES
        ? values.tradeSlugs
        : [...values.tradeSlugs, slug];
    set('tradeSlugs', next);
    if (!payTouched) set('payPeriod', suggestedPayPeriod(next[0]));
  };

  // Título sugerido con lo ya elegido: "Se necesita albañil en Quilca".
  const districtName = districts.find((d) => d.code === values.districtUbigeo)?.name ?? post?.districtName;
  const mainTrade = values.tradeSlugs[0] ? tradeName(values.tradeSlugs[0]).toLowerCase() : null;
  const place = districtName ? ` en ${districtName}` : '';
  const suggestion = mainTrade
    ? values.type === 'HIRING'
      ? `Se necesita ${mainTrade}${place}`
      : `${mainTrade.charAt(0).toUpperCase()}${mainTrade.slice(1)} disponible${place}`
    : null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed = postInputSchema.safeParse({
      type: values.type,
      tradeSlugs: values.tradeSlugs,
      title: values.title,
      description: values.description,
      districtUbigeo: values.districtUbigeo ?? '',
      locationReference: values.locationReference,
      workersNeeded: values.type === 'HIRING' ? toNumber(values.workersNeeded) : null,
      payPeriod: values.payPeriod,
      payAmount:
        values.payPeriod === 'NEGOTIABLE' || (values.payPeriod === 'CONTRACT' && values.contractMode === 'QUOTE')
          ? null
          : toNumber(values.payAmount),
      startDate: values.startDate || null,
      duration: values.duration || null,
      contactMode: values.contactMode,
      imageIds: images.map((m) => m.id),
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      setError('Revisa los campos marcados.');
      return;
    }

    setSaving(true);
    try {
      const saved = post ? await postsApi.update(post.id, parsed.data) : await postsApi.create(parsed.data);
      router.push(post ? routes.post(saved.id) : `${routes.post(saved.id)}?published=1`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      setError(err instanceof ApiError ? err.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.');
      setSaving(false);
    }
  };

  return (
    <Box component="form" onSubmit={(e) => void handleSubmit(e)} noValidate>
      <Stack spacing={2.5}>
        <Section step={1} title="¿Qué quieres publicar?">
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            {TYPE_OPTIONS.map((option) => (
              <Option
                key={option.type}
                active={values.type === option.type}
                icon={option.icon}
                title={option.title}
                text={option.text}
                onClick={() => set('type', option.type)}
              />
            ))}
          </Box>
        </Section>

        <Section
          step={2}
          title={values.type === 'HIRING' ? '¿Qué oficios necesitas?' : '¿En qué oficios trabajas?'}
          hint={`Toca hasta ${MAX_POST_TRADES}. Así te encuentran los que buscan por oficio.`}
        >
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {TRADES.map((trade) => {
              const active = values.tradeSlugs.includes(trade.slug);
              return (
                <Chip
                  key={trade.slug}
                  icon={TRADE_ICONS[trade.slug]}
                  label={trade.name}
                  onClick={() => toggleTrade(trade.slug)}
                  color={active ? 'primary' : 'default'}
                  variant={active ? 'filled' : 'outlined'}
                  disabled={!active && values.tradeSlugs.length >= MAX_POST_TRADES}
                  aria-pressed={active}
                  sx={{ height: 40, fontSize: '0.95rem', borderRadius: 5 }}
                />
              );
            })}
          </Box>
          {errors.tradeSlugs && (
            <Typography variant="body2" sx={{ color: 'error.main', mt: 1 }}>
              {errors.tradeSlugs}
            </Typography>
          )}
        </Section>

        <Section step={3} title="¿Dónde?">
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DistrictField
                label="Distrito"
                value={values.districtUbigeo}
                currentName={post?.districtName ?? null}
                onChange={(code) => set('districtUbigeo', code)}
                error={errors.districtUbigeo}
                emptyLabel="Elige el distrito"
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Referencia (opcional)"
                placeholder="Ej.: Sector La Pampa, cerca al mercado"
                value={values.locationReference}
                onChange={(e) => set('locationReference', e.target.value)}
                error={!!errors.locationReference}
                helperText={errors.locationReference ?? 'No pongas tu dirección exacta.'}
                slotProps={{ htmlInput: { maxLength: 200 } }}
              />
            </Grid>
          </Grid>
        </Section>

        <Section step={4} title="Cuéntalo">
          <Stack spacing={2}>
            <Box>
              <TextField
                label="Título del aviso"
                placeholder={
                  values.type === 'HIRING' ? 'Ej.: Se necesitan 2 albañiles para casa en Camaná' : 'Ej.: Albañil con experiencia disponible'
                }
                value={values.title}
                onChange={(e) => set('title', e.target.value)}
                error={!!errors.title}
                helperText={errors.title ?? `${values.title.length}/120`}
                slotProps={{ htmlInput: { maxLength: 120 } }}
              />
              {suggestion && values.title !== suggestion && (
                <Button size="small" startIcon={<AutoFixHighIcon />} onClick={() => set('title', suggestion)} sx={{ mt: 0.5 }}>
                  Usar: “{suggestion}”
                </Button>
              )}
            </Box>
            <TextField
              label="Detalles"
              placeholder={DESCRIPTION_HINT[values.type]}
              multiline
              minRows={4}
              value={values.description}
              onChange={(e) => set('description', e.target.value)}
              error={!!errors.description}
              helperText={errors.description ?? `${values.description.length}/2000`}
              slotProps={{ htmlInput: { maxLength: 2000 } }}
            />
            {(mentionsPhone(values.description) || mentionsPhone(values.title)) && (
              <Alert severity="warning">
                {contactModeFor(values.type, values.contactMode) === 'WHATSAPP'
                  ? 'No hace falta poner tu número: el botón de WhatsApp ya lo muestra a quienes ingresan. Si lo pones aquí, lo verá cualquiera.'
                  : 'Elegiste no mostrar tu número, pero si lo pones aquí lo verá cualquiera.'}
              </Alert>
            )}
          </Stack>
        </Section>

        <Section
          step={5}
          title={values.type === 'HIRING' ? '¿Cómo vas a pagar?' : '¿Cómo cobras?'}
          hint="Los maestros y contratistas suelen trabajar por contrato o por jornal; los ayudantes, por jornal."
        >
          <PayFields
            type={values.type}
            payPeriod={values.payPeriod}
            payAmount={values.payAmount}
            contractMode={values.contractMode}
            onPeriodChange={(period) => {
              setPayTouched(true);
              set('payPeriod', period);
              setErrors((prev) => ({ ...prev, payAmount: '' }));
            }}
            onAmountChange={(amount) => {
              setPayTouched(true);
              set('payAmount', amount);
            }}
            onContractModeChange={(mode) => {
              setPayTouched(true);
              set('contractMode', mode);
              setErrors((prev) => ({ ...prev, payAmount: '' }));
            }}
            error={errors.payAmount}
          />
        </Section>

        <Section step={6} title={values.type === 'HIRING' ? 'Personas y fechas' : '¿Cuándo puedes?'}>
          <Grid container spacing={2}>
            {values.type === 'HIRING' && (
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="¿Cuántas personas?"
                  value={values.workersNeeded}
                  onChange={(e) => set('workersNeeded', e.target.value.replace(/\D/g, ''))}
                  error={!!errors.workersNeeded}
                  helperText={errors.workersNeeded}
                  slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 2 } }}
                />
              </Grid>
            )}
            <Grid size={{ xs: 12, sm: values.type === 'HIRING' ? 4 : 6 }}>
              <DateField
                label={values.type === 'HIRING' ? 'Desde cuándo' : 'Disponible desde'}
                value={values.startDate || null}
                onChange={(date) => set('startDate', date ?? '')}
                // Al editar, una fecha ya pasada se conserva (si no, el campo la marcaría como inválida).
                minDate={post?.startDate && post.startDate < today ? post.startDate : today}
                error={!!errors.startDate}
                helperText={errors.startDate ?? 'Opcional'}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: values.type === 'HIRING' ? 4 : 6 }}>
              <TextField
                select
                label="Por cuánto tiempo"
                value={values.duration}
                onChange={(e) => set('duration', e.target.value as PostDuration | '')}
              >
                <MenuItem value="">
                  <em>Sin especificar</em>
                </MenuItem>
                {(Object.keys(POST_DURATIONS) as PostDuration[]).map((key) => (
                  <MenuItem key={key} value={key}>
                    {POST_DURATIONS[key]}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </Section>

        <Section
          step={7}
          title="Fotos (opcional)"
          hint={
            values.type === 'HIRING'
              ? 'De la obra o de lo que se quiere construir. Los avisos con fotos reciben más mensajes.'
              : 'De trabajos que hiciste. Valen más que cualquier papel.'
          }
        >
          <PhotoPicker
            images={images}
            onChange={setImages}
            max={MAX_POST_IMAGES}
            onUploadingChange={setUploading}
            error={errors.imageIds}
            columns={{ xs: 3, sm: 6 }}
          />
        </Section>

        {/* "Se necesita" va siempre con "Me interesa": al cliente no lo llenan de mensajes. */}
        <Section step={8} title={values.type === 'HIRING' ? '¿Cómo te contactan?' : '¿Cómo quieres que te contacten?'}>
          {values.type === 'HIRING' ? (
            <Alert severity="info" icon={<ContactPageIcon />}>
              Tu número no se muestra. Los interesados tocan “Me interesa” y dejan sus datos; te avisamos en la campana y por correo, y tú
              escribes a quien te convenza.
            </Alert>
          ) : (
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              {CONTACT_OPTIONS.map((option) => (
                <Option
                  key={option.mode}
                  active={values.contactMode === option.mode}
                  icon={option.icon}
                  title={option.title}
                  text={option.text}
                  onClick={() => set('contactMode', option.mode)}
                />
              ))}
            </Box>
          )}
        </Section>

        <Alert severity="info">El aviso dura 30 días; después lo renuevas con un toque.</Alert>

        {error && <Alert severity="error">{error}</Alert>}

        <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end', flexWrap: 'wrap-reverse' }}>
          <Button color="inherit" onClick={() => router.back()} disabled={saving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={saving || uploading > 0}
            endIcon={saving ? <CircularProgress size={18} color="inherit" /> : undefined}
            sx={{ minWidth: { xs: '100%', sm: 240 } }}
          >
            {saving ? 'Guardando…' : uploading > 0 ? 'Subiendo fotos…' : post ? 'Guardar cambios' : 'Publicar aviso'}
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}
