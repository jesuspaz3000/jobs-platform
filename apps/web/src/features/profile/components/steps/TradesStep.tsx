'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import {
  EXPERIENCE_OPTIONS,
  MAX_PROFILE_TRADES,
  type MyProfileResponse,
  TRADE_GROUPS,
  type TradeGroup,
  TRADES,
  type TradeSlug,
} from '@jobs/contracts';
import { TRADE_ICONS } from '@/components/ui/trade-icons';
import { profileApi } from '../../api/profile.api';
import { useStepSave } from '../../hooks/useStepSave';
import StepActions from '../StepActions';

type Selected = { slug: TradeSlug; yearsExperience: number | null };

const GROUPS = Object.keys(TRADE_GROUPS) as TradeGroup[];

/** Paso 1: oficios (toque para elegir) y años de experiencia en cada uno. */
type Props = {
  profile: MyProfileResponse;
  onSaved: (p: MyProfileResponse) => void;
  onBack?: () => void;
  inDialog?: boolean;
};

export default function TradesStep({ profile, onSaved, onBack, inDialog }: Props) {
  const [selected, setSelected] = useState<Selected[]>(() =>
    profile.trades.map((t) => ({ slug: t.slug, yearsExperience: t.yearsExperience })),
  );
  const { saving, error, setError, save } = useStepSave(onSaved);
  const isFull = selected.length >= MAX_PROFILE_TRADES;

  const toggle = (slug: TradeSlug) => {
    setError(null);
    setSelected((prev) =>
      prev.some((s) => s.slug === slug)
        ? prev.filter((s) => s.slug !== slug)
        : prev.length >= MAX_PROFILE_TRADES
          ? prev
          : [...prev, { slug, yearsExperience: null }],
    );
  };

  const setYears = (slug: TradeSlug, value: string) =>
    setSelected((prev) => prev.map((s) => (s.slug === slug ? { ...s, yearsExperience: value === '' ? null : Number(value) } : s)));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (selected.length === 0) {
      setError('Elige al menos un oficio.');
      return;
    }
    void save(() => profileApi.setTrades({ trades: selected }));
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Typography variant="h5" component="h2">
        ¿En qué trabajas?
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
        Toca tus oficios (hasta {MAX_PROFILE_TRADES}). Así te encuentran los que buscan personal.
      </Typography>

      {GROUPS.map((group) => (
        <Box key={group} sx={{ mt: 3 }}>
          <Typography variant="overline" sx={{ color: 'text.secondary' }}>
            {TRADE_GROUPS[group]}
          </Typography>
          <Box sx={{ mt: 1, display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)', md: 'repeat(4, 1fr)' } }}>
            {TRADES.filter((t) => t.group === group).map((trade) => {
              const active = selected.some((s) => s.slug === trade.slug);
              return (
                <ButtonBase
                  key={trade.slug}
                  onClick={() => toggle(trade.slug)}
                  disabled={!active && isFull}
                  aria-pressed={active}
                  sx={{
                    position: 'relative',
                    p: 1.5,
                    gap: 1,
                    minHeight: 64,
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    borderRadius: 2,
                    border: 2,
                    borderColor: active ? 'primary.main' : 'divider',
                    bgcolor: active ? 'action.selected' : 'transparent',
                    transition: 'border-color .15s, background-color .15s',
                    '&:hover': { borderColor: active ? 'primary.main' : 'text.secondary' },
                    '&.Mui-disabled': { opacity: 0.45 },
                    '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main', outlineOffset: 2 },
                  }}
                >
                  <Box sx={{ color: active ? 'primary.main' : 'text.secondary', display: 'flex' }}>{TRADE_ICONS[trade.slug]}</Box>
                  <Typography sx={{ fontWeight: 600, lineHeight: 1.2, fontSize: '0.95rem' }}>{trade.name}</Typography>
                  {active && <CheckCircleIcon sx={{ position: 'absolute', top: 6, right: 6, fontSize: 18, color: 'primary.main' }} />}
                </ButtonBase>
              );
            })}
          </Box>
        </Box>
      ))}

      {selected.length > 0 && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="h6" component="h3">
            ¿Cuánta experiencia tienes?
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
            Aproximado, como se lo dirías a un cliente.
          </Typography>
          <Stack spacing={2}>
            {selected.map((s) => (
              <TextField
                key={s.slug}
                select
                label={TRADES.find((t) => t.slug === s.slug)?.name}
                value={s.yearsExperience ?? ''}
                onChange={(e) => setYears(s.slug, e.target.value)}
              >
                <MenuItem value="">
                  <em>Prefiero no decir</em>
                </MenuItem>
                {EXPERIENCE_OPTIONS.map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </TextField>
            ))}
          </Stack>
        </Box>
      )}

      <StepActions saving={saving} error={error} onBack={onBack} inDialog={inDialog} />
    </form>
  );
}
