'use client';

type Props = {
  /** Varios archivos a la vez (fotos de un trabajo). */
  multiple?: boolean;
  onPick: (files: File[]) => void;
};

/**
 * Input oculto para elegir fotos. Va DENTRO de un botón con `component="label"` (patrón de MUI):
 * al tocar el botón se abre el selector, sin refs.
 * `accept="image/*"`: en el celular ofrece cámara o galería. Se limpia después de elegir para
 * poder volver a elegir la misma foto.
 */
export default function PhotoInput({ multiple, onPick }: Props) {
  return (
    <input
      type="file"
      accept="image/*"
      multiple={multiple}
      hidden
      onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = '';
        if (files.length) onPick(files);
      }}
    />
  );
}
