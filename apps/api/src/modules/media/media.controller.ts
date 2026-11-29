import { Controller, Get, Header, Param, Post, StreamableFile, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { MEDIA_MAX_BYTES, type MediaResponse, mediaIdSchema } from '@jobs/contracts';
import { CurrentAuth } from '../../shared/http/current-auth.decorator.js';
import { Public } from '../../shared/http/public.decorator.js';
import { UPLOAD_LIMIT } from '../../shared/http/rate-limit.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { MediaService } from './media.service.js';

@ApiTags('media')
@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post()
  @ApiCookieAuth()
  @Throttle({ default: UPLOAD_LIMIT })
  // En memoria (multer por defecto), con límite de tamaño y un solo archivo:
  // el tipo real se verifica por los bytes antes de guardar nada.
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MEDIA_MAX_BYTES, files: 1 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @ApiOperation({ summary: 'Subir una foto (JPG, PNG o WebP, hasta 10 MB)' })
  upload(@CurrentAuth() auth: AuthContext, @UploadedFile() file: Express.Multer.File | undefined): Promise<MediaResponse> {
    return this.media.upload(auth.user.id, file);
  }

  /** Público: las fotos de perfiles y trabajos se ven sin cuenta (la URL usa un UUID: no se puede recorrer). */
  @Public()
  @Get(':id')
  // Una imagen nunca cambia con el mismo id.
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({ summary: 'Archivo de una foto' })
  async file(@Param('id', { schema: mediaIdSchema }) id: string): Promise<StreamableFile> {
    const file = await this.media.open(id);
    return new StreamableFile(file.stream, { type: file.mimeType, length: file.size, disposition: 'inline' });
  }
}
