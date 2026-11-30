'use client';

import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ForumIcon from '@mui/icons-material/Forum';
import TodayIcon from '@mui/icons-material/Today';
import type { PayPeriod, PostType } from '@jobs/contracts';

/** Modalidad elegida (el sueldo agrupa semanal y mensual). */
type Mode = 'DAY' | 'CONTRACT' | 'SALARY' | 'NEGOTIABLE';
/** En contrato: con presupuesto estimado o "a cotizar" (sin monto). */
export type ContractMode = 'QUOTE' | 'ESTIMATE';

const modeOf = (period: PayPeriod): Mode => (period === 'WEEK' || period === 'MONTH' ? 'SALARY' : period);

const MODES: { mode: Mode; icon: React.ReactNode; title: string; text: Record<PostType, string> }[] = [
  {
    mode: 'CONTRACT',
    icon: <AssignmentIcon />,
    title: 'Por contrato',
    text: { HIRING: 'Un precio por toda la obra', AVAILABLE: 'Cobro por toda la obra' },
  },
  { mode: 'DAY', icon: <TodayIcon />, title: 'Jornal', text: { HIRING: 'Pago por día trabajado', AVAILABLE: 'Cobro por día' } },
  {
    mode: 'SALARY',
    icon: <AccountBalanceWalletIcon />,
    title: 'Sueldo fijo',
    text: { HIRING: 'Semanal o mensual', AVAILABLE: 'Semanal o mensual' },
  },
  { mode: 'NEGOTIABLE', icon: <ForumIcon />, title: 'A tratar', text: { HIRING: 'Se conversa', AVAILABLE: 'Se conversa' } },
];

const AMOUNT_LABEL: Record<Exclude<PayPeriod, 'NEGOTIABLE'>, string> = {
  DAY: 'Jornal por día',
  CONTRACT: 'Presupuesto estimado de toda la obra',
  WEEK: 'Sueldo por semana',
  MONTH: 'Sueldo al mes',
};

type Props = {
  type: PostType;
  payPeriod: PayPeriod;
  payAmount: string;
  contractMode: ContractMode;
  onPeriodChange: (period: PayPeriod) => void;
  onAmountChange: (amount: string) => void;
  onContractModeChange: (mode: ContractMode) => void;
  error?: string;
};

/**
 * Modalidad de pago como se trabaja en obra: por contrato (con estimado o a cotizar), jornal,
 * sueldo fijo (semanal o mensual) o a tratar. Cada una pide solo el monto que le corresponde.
 */
export default function PayFields({ type, payPeriod, payAmount, contractMode, onPeriodChange, onAmountChange, onContractModeChange, error }: Props) {
  const mode = modeOf(payPeriod);
  const hiring = type === 'HIRING';
  const showAmount = payPeriod !== 'NEGOTIABLE' && !(payPeriod === 'CONTRACT' && contractMode === 'QUOTE');

  const pick = (next: Mode) => {
    if (next === mode) return;
    onPeriodChange(next === 'SALARY' ? 'WEEK' : next);
  };

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' } }}>
        {MODES.map((option) => {
          const active = option.mode === mode;
          return (
            <ButtonBase
              key={option.mode}
              onClick={() => pick(option.mode)}
              aria-pressed={active}
              sx={{
                position: 'relative',
                p: 1.5,
                gap: 0.5,
                flexDirection: 'column',
                alignItems: 'flex-start',
                textAlign: 'left',
                borderRadius: 2,
                border: 2,
                borderColor: active ? 'primary.main' : 'divider',
                bgcolor: active ? 'action.selected' : 'transparent',
                '&.Mui-focusVisible': { outline: 2, outlineColor: 'primary.main', outlineOffset: 2 },
              }}
            >
              <Box sx={{ color: active ? 'warning.main' : 'text.secondary', display: 'flex' }}>{option.icon}</Box>
              <Typography sx={{ fontWeight: 700, lineHeight: 1.2 }}>{option.title}</Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.3 }}>
                {option.text[type]}
              </Typography>
              {active && <CheckCircleIcon sx={{ position: 'absolute', top: 8, right: 8, fontSize: 18, color: 'primary.main' }} />}
            </ButtonBase>
          );
        })}
      </Box>

      {mode === 'CONTRACT' && (
        <ToggleButtonGroup
          exclusive
          size="small"
          value={contractMode}
          onChange={(_, next: ContractMode | null) => next && onContractModeChange(next)}
          aria-label="Precio del contrato"
          sx={{ flexWrap: 'wrap', '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 600, px: 2 } }}
        >
          <ToggleButton value="QUOTE">{hiring ? 'Que me coticen' : 'Cotizo cada obra'}</ToggleButton>
          <ToggleButton value="ESTIMATE">{hiring ? 'Tengo un presupuesto estimado' : 'Tengo un precio referencial'}</ToggleButton>
        </ToggleButtonGroup>
      )}

      {mode === 'SALARY' && (
        <ToggleButtonGroup
          exclusive
          size="small"
          value={payPeriod}
          onChange={(_, next: PayPeriod | null) => next && onPeriodChange(next)}
          aria-label="Cada cuánto se paga el sueldo"
          sx={{ '& .MuiToggleButton-root': { textTransform: 'none', fontWeight: 600, px: 2 } }}
        >
          <ToggleButton value="WEEK">Semanal</ToggleButton>
          <ToggleButton value="MONTH">Mensual</ToggleButton>
        </ToggleButtonGroup>
      )}

      {showAmount ? (
        <TextField
          label={AMOUNT_LABEL[payPeriod as Exclude<PayPeriod, 'NEGOTIABLE'>]}
          placeholder={payPeriod === 'CONTRACT' ? 'Ej.: 15000' : payPeriod === 'MONTH' ? 'Ej.: 2400' : payPeriod === 'WEEK' ? 'Ej.: 600' : 'Ej.: 90'}
          value={payAmount}
          onChange={(e) => onAmountChange(e.target.value.replace(/[^\d.,]/g, ''))}
          error={!!error}
          helperText={error ?? (payPeriod === 'CONTRACT' ? 'Aproximado, en soles. El precio final se acuerda al ver la obra.' : 'En soles.')}
          slotProps={{
            htmlInput: { inputMode: 'decimal', maxLength: 9 },
            input: { startAdornment: <InputAdornment position="start">S/</InputAdornment> },
          }}
          sx={{ maxWidth: { sm: 360 } }}
        />
      ) : (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {payPeriod === 'NEGOTIABLE'
            ? 'El pago se conversa por WhatsApp.'
            : hiring
              ? 'Los maestros te escriben, ven la obra y te pasan su presupuesto.'
              : 'El cliente te escribe y, después de ver la obra, le pasas tu presupuesto.'}
        </Typography>
      )}
    </Stack>
  );
}
