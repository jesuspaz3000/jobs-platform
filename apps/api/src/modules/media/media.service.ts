import { createHash, randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException, UnsupportedMediaTypeException } from '@nestjs/common';
import { MEDIA_MAX_BYTES, MEDIA_MIME_TYPES, type MediaResponse, mediaPath } from '@jobs/contracts';
import type { Tx } from '../../shared/database/database.module.js';
import { MediaStorage } from '../../shared/storage/media-storage.js';
import { sniffImage } from './image-sniff.js';
import { MediaRepository, type MediaRow } from './media.repository.js';

const ALLOWED = new Set<string>(MEDIA_MIME_TYPES);

/** Lo mínimo para armar la respuesta (sirve también para filas leídas con un join). */
export type MediaRef = Pick<MediaRow, 'publicId' | 'width' | 'height'>;

export const toMediaResponse = (row: MediaRef): MediaResponse => ({
  id: row.publicId,
  url: mediaPath(row.publicId),
  width: row.width,
  height: row.height,
});

@Injectable()
export class MediaService {
  constructor(
    private readonly repo: MediaRepository,
    private readonly storage: MediaStorage,
  ) {}

  /**
   * Guarda una imagen del usuario. El tipo se decide por los BYTES (no por el nombre ni por lo que
   * declara el navegador) y la ruta la genera el servidor. Si ya subió exactamente esa foto, se reutiliza.
   */
  async upload(ownerId: number, file: { buffer: Buffer; size: number } | undefined): Promise<MediaResponse> {
    if (!file || file.size === 0) throw new BadRequestException('Adjunta una foto');
    if (file.size > MEDIA_MAX_BYTES) throw new BadRequestException('La foto supera los 10 MB');
    const image = sniffImage(file.buffer);
    if (!image || !ALLOWED.has(image.mimeType)) {
      throw new UnsupportedMediaTypeException('Formato no admitido: sube una foto JPG, PNG o WebP');
    }

    const checksum = createHash('sha256').update(file.buffer).digest('hex');
    const existing = await this.repo.findByChecksum(ownerId, checksum);
    if (existing) return toMediaResponse(existing);

    // Carpeta por usuario: facilita borrar todo lo de una cuenta.
    const storageKey = `users/${ownerId}/${randomUUID()}.${image.ext}`;
    await this.storage.put(storageKey, file.buffer, image.mimeType);
    const row = await this.repo.insert({
      ownerId,
      storageKey,
      mimeType: image.mimeType,
      sizeBytes: file.size,
      width: image.width,
      height: image.height,
      checksumSha256: checksum,
    });
    if (row) return toMediaResponse(row);

    // Otra subida simultánea del mismo archivo ganó: se usa esa y se borra esta copia.
    await this.storage.delete(storageKey);
    const winner = await this.repo.findByChecksum(ownerId, checksum);
    if (!winner) throw new Error('No se pudo guardar la imagen');
    return toMediaResponse(winner);
  }

  /** Archivo para enviarlo. 404 si no existe. */
  async open(publicId: string) {
    const row = await this.repo.findByPublicId(publicId);
    const file = row && (await this.storage.open(row.storageKey));
    if (!row || !file) throw new NotFoundException('Imagen no encontrada');
    return { ...file, mimeType: row.mimeType };
  }

  /**
   * Traduce ids públicos a filas, verificando que TODAS las fotos sean del usuario
   * (nadie puede poner en su perfil la foto de otro). Respeta el orden recibido.
   */
  async resolveOwned(ownerId: number, publicIds: string[], tx?: Tx): Promise<MediaRow[]> {
    const rows = await this.repo.findOwned(ownerId, publicIds, tx);
    const byPublicId = new Map(rows.map((r) => [r.publicId, r]));
    const ordered = publicIds.map((id) => byPublicId.get(id));
    if (ordered.some((r) => !r)) throw new BadRequestException('Alguna foto no existe (vuelve a subirla)');
    return ordered as MediaRow[];
  }
}
