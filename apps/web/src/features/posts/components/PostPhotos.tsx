'use client';

import { useRef, useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import IconButton from '@mui/material/IconButton';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ZoomOutMapIcon from '@mui/icons-material/ZoomOutMap';
import type { MediaResponse } from '@jobs/contracts';
import Lightbox from '@/components/ui/Lightbox';
import { mediaSrc } from '@/lib/media';

const arrowSx = {
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  bgcolor: 'rgba(0,0,0,0.55)',
  color: 'common.white',
  '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
} as const;

/** Deslizar el dedo al menos esto (px) cambia de foto. */
const SWIPE_MIN = 40;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Carrusel de fotos del aviso: la foto entera (sin recortar, sirve para fotos verticales u
 * horizontales) que se desliza con suavidad: flechas, arrastrar con el dedo y miniaturas.
 * Es infinito: después de la última viene la primera, siempre deslizando hacia el mismo lado.
 * Al tocar la foto se abre a pantalla completa.
 */
export default function PostPhotos({ images, title }: { images: MediaResponse[]; title: string }) {
  // Posición en la tira [copia de la última, ...fotos, copia de la primera]: la foto i está en i + 1.
  // Al pasar de la última a la primera se desliza hacia la copia y, al terminar, salta sin animación a la real.
  const [pos, setPos] = useState(1);
  const [animate, setAnimate] = useState(true);
  const [fullscreen, setFullscreen] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  // Cuánto arrastró el dedo (px): la tira sigue al dedo y al soltar se acomoda con la animación.
  const [drag, setDrag] = useState(0);
  if (images.length === 0) return null;

  const count = images.length;
  const many = count > 1;
  // Foto real que se ve (también cuando la tira está sobre una copia).
  const current = (((pos - 1) % count) + count) % count;
  // Copias en los extremos solo si hay más de una foto.
  const slides = many ? [images[count - 1], ...images, images[0]] : images;
  const offset = many ? pos : 0;

  /** Ir a la foto real i, sin animación (desde la pantalla completa o al terminar en una copia). */
  const jumpTo = (i: number) => {
    setAnimate(false);
    setPos(i + 1);
  };

  const move = (delta: number) => {
    if (!many) return;
    // Quedó sobre una copia (no llegó el fin de la animación, p. ej. con el panel oculto): ir a la foto real.
    if (pos === 0 || pos === count + 1) return jumpTo(pos === 0 ? count - 1 : 0);
    const next = pos + delta;
    // Sin animaciones no hay "fin de transición": se va directo a la foto real.
    if (reducedMotion() && (next === 0 || next === count + 1)) return jumpTo((next - 1 + count) % count);
    setAnimate(true);
    setPos(next);
  };

  const goTo = (i: number) => {
    setAnimate(true);
    setPos(i + 1);
  };

  /** Terminó de deslizar: si quedó sobre una copia, salta (sin que se note) a la foto real. */
  const handleTransitionEnd = (event: React.TransitionEvent) => {
    if (event.target !== event.currentTarget) return;
    if (pos === 0) jumpTo(count - 1);
    else if (pos === count + 1) jumpTo(0);
  };

  return (
    <>
      <Box
        sx={{
          position: 'relative',
          borderRadius: 2,
          overflow: 'hidden',
          bgcolor: 'grey.900',
          aspectRatio: '4 / 3',
        }}
        onTouchStart={(e) => {
          if (many) touchX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchMove={(e) => {
          const start = touchX.current;
          const x = e.touches[0]?.clientX;
          if (start != null && x != null) setDrag(x - start);
        }}
        onTouchEnd={() => {
          const dx = drag;
          touchX.current = null;
          setDrag(0);
          if (Math.abs(dx) >= SWIPE_MIN) move(dx < 0 ? 1 : -1);
          else setAnimate(true); // arrastre corto: vuelve a su lugar deslizando
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
      >
        {/* Tira con todas las fotos: se desliza hasta la elegida (o sigue al dedo mientras arrastra). */}
        <Box
          onTransitionEnd={handleTransitionEnd}
          sx={{
            display: 'flex',
            height: '100%',
            transform: `translateX(calc(${-offset * 100}% + ${drag}px))`,
            transition: drag || !animate ? 'none' : 'transform .4s cubic-bezier(.25,.8,.25,1)',
            '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
          }}
        >
          {slides.map((img, slot) => {
            // Foto real de este lugar de la tira (las copias de los extremos apuntan a la última y a la primera).
            const i = many ? (slot - 1 + count) % count : slot;
            const visible = slot === offset;
            return (
              <ButtonBase
                key={`${slot}-${img.id}`}
                onClick={() => setFullscreen(i)}
                aria-label={`Ver foto ${i + 1} en pantalla completa`}
                aria-hidden={!visible}
                tabIndex={visible ? 0 : -1}
                sx={{
                  flex: '0 0 100%',
                  height: '100%',
                  '&.Mui-focusVisible': {
                    outline: 2,
                    outlineColor: 'primary.main',
                    outlineOffset: -2,
                  },
                }}
              >
                {/* contain: se ve la foto completa; el fondo oscuro rellena los costados. */}
                <Box
                  component="img"
                  src={mediaSrc(img.url)}
                  alt={`${title}, foto ${i + 1}`}
                  draggable={false}
                  sx={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              </ButtonBase>
            );
          })}
        </Box>

        {many && (
          <>
            <IconButton aria-label="Foto anterior" onClick={() => move(-1)} sx={{ ...arrowSx, left: 8 }}>
              <ChevronLeftIcon fontSize="large" />
            </IconButton>
            <IconButton aria-label="Foto siguiente" onClick={() => move(1)} sx={{ ...arrowSx, right: 8 }}>
              <ChevronRightIcon fontSize="large" />
            </IconButton>
          </>
        )}

        <Box
          sx={{
            position: 'absolute',
            right: 10,
            bottom: 10,
            px: 1,
            py: 0.25,
            borderRadius: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            bgcolor: 'rgba(0,0,0,0.65)',
            color: 'common.white',
            fontSize: '0.85rem',
            fontWeight: 600,
            pointerEvents: 'none',
          }}
        >
          {many && `${current + 1} / ${count}`}
          <ZoomOutMapIcon sx={{ fontSize: 16 }} />
        </Box>
      </Box>

      {many && (
        // Miniaturas con tamaño fijo (no dependen del alto de la fila) y desplazables si son muchas.
        <Box sx={{ mt: 1, display: 'flex', gap: 1, overflowX: 'auto', pb: 0.5 }}>
          {images.map((img, i) => (
            <ButtonBase
              key={img.id}
              onClick={() => goTo(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === current ? 'true' : undefined}
              sx={{
                flex: '0 0 auto',
                width: 72,
                height: 72,
                borderRadius: 1.5,
                overflow: 'hidden',
                border: 2,
                borderColor: i === current ? 'primary.main' : 'transparent',
                opacity: i === current ? 1 : 0.7,
                transition: 'opacity .15s, border-color .15s',
                '&:hover': { opacity: 1 },
                '&.Mui-focusVisible': { borderColor: 'primary.main' },
              }}
            >
              <Box
                component="img"
                src={mediaSrc(img.url)}
                alt=""
                loading="lazy"
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            </ButtonBase>
          ))}
        </Box>
      )}

      <Lightbox
        index={fullscreen}
        images={images}
        title={title}
        onIndexChange={(i) => {
          setFullscreen(i);
          jumpTo(i);
        }}
        onClose={() => setFullscreen(null)}
      />
    </>
  );
}
