'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CheckIcon from '@mui/icons-material/Check';
import { MAX_SKILLS, type MyProfileResponse, suggestedSkills } from '@jobs/contracts';
import { profileApi } from '../../api/profile.api';
import { useStepSave } from '../../hooks/useStepSave';
import StepActions from '../StepActions';

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

type Props = { profile: MyProfileResponse; onSaved: (p: MyProfileResponse) => void; onBack: () => void; inDialog?: boolean };

/** Paso 2: lo que sabe hacer. Se marcan sugerencias según sus oficios; también puede escribir las suyas. */
export default function SkillsStep({ profile, onSaved, onBack, inDialog }: Props) {
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [custom, setCustom] = useState('');
  const { saving, error, setError, save } = useStepSave(onSaved);

  const suggestions = suggestedSkills(profile.trades.map((t) => t.slug));
  // Las propias (que no están en las sugerencias) también se muestran para poder quitarlas.
  const own = skills.filter((s) => !suggestions.some((x) => same(x, s)));
  const has = (skill: string) => skills.some((s) => same(s, skill));
  const isFull = skills.length >= MAX_SKILLS;

  const toggle = (skill: string) => {
    setError(null);
    setSkills((prev) => (prev.some((s) => same(s, skill)) ? prev.filter((s) => !same(s, skill)) : isFull ? prev : [...prev, skill]));
  };

  const addCustom = () => {
    const value = custom.trim();
    if (value.length < 2) return;
    if (!has(value) && !isFull) setSkills((prev) => [...prev, value.slice(0, 40)]);
    setCustom('');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void save(() => profileApi.update({ skills }));
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Typography variant="h5" component="h2">
        ¿Qué sabes hacer?
      </Typography>
      <Typography sx={{ color: 'text.secondary', mt: 0.5 }}>
        Toca las tareas que dominas. Mientras más marques, mejor te conocen. ({skills.length}/{MAX_SKILLS})
      </Typography>

      {suggestions.length > 0 ? (
        <Box sx={{ mt: 3, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {suggestions.map((skill) => {
            const active = has(skill);
            return (
              <Chip
                key={skill}
                label={skill}
                onClick={() => toggle(skill)}
                icon={active ? <CheckIcon /> : <AddIcon />}
                color={active ? 'primary' : 'default'}
                variant={active ? 'filled' : 'outlined'}
                disabled={!active && isFull}
                aria-pressed={active}
                sx={{ height: 40, fontSize: '0.95rem', borderRadius: 5 }}
              />
            );
          })}
        </Box>
      ) : (
        <Typography sx={{ mt: 2, color: 'text.secondary' }}>Elige tus oficios para ver sugerencias, o escribe tus tareas abajo.</Typography>
      )}

      {own.length > 0 && (
        <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {own.map((skill) => (
            <Chip
              key={skill}
              label={skill}
              color="primary"
              onDelete={() => toggle(skill)}
              sx={{ height: 40, fontSize: '0.95rem', borderRadius: 5 }}
            />
          ))}
        </Box>
      )}

      <Stack direction="row" spacing={1} sx={{ mt: 3, alignItems: 'flex-start' }}>
        <TextField
          size="small"
          label="Agregar otra tarea"
          placeholder="Ej.: Pisos de cemento pulido"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            // Enter agrega la tarea (no envía el formulario).
            if (e.key === 'Enter') {
              e.preventDefault();
              addCustom();
            }
          }}
          slotProps={{ htmlInput: { maxLength: 40 } }}
          disabled={isFull}
        />
        <Button variant="outlined" color="secondary" onClick={addCustom} disabled={isFull || custom.trim().length < 2} sx={{ flexShrink: 0, height: 40 }}>
          Agregar
        </Button>
      </Stack>

      <StepActions saving={saving} error={error} onBack={onBack} inDialog={inDialog} />
    </form>
  );
}
