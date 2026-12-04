import { Body, Controller, Delete, Get, Header, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  type ContactResponse,
  postIdSchema,
  type PostInterestInput,
  postInterestSchema,
  type PostListQuery,
  postListQuerySchema,
  type PostListResponse,
  type PostResponse,
} from '@jobs/contracts';
import { CurrentAuth, OptionalAuth } from '../../shared/http/current-auth.decorator.js';
import { Public } from '../../shared/http/public.decorator.js';
import { CONTACT_LIMIT } from '../../shared/http/rate-limit.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { PostsService } from './posts.service.js';

// Avisos públicos: cualquiera puede mirar sin registrarse; para contactar hace falta sesión.
@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Avisos activos, los más nuevos primero (?type=&trade=&district=&province=&page=)' })
  list(@Query({ schema: postListQuerySchema }) query: PostListQuery): Promise<PostListResponse> {
    return this.posts.list(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Detalle de un aviso (pausados o vencidos: solo su autor)' })
  get(@Param('id', { schema: postIdSchema }) id: number, @OptionalAuth() viewer: AuthContext | undefined): Promise<PostResponse> {
    return this.posts.get(id, viewer);
  }

  @Post(':id/contact')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: CONTACT_LIMIT })
  @ApiCookieAuth()
  @ApiOperation({ summary: 'WhatsApp de quien publicó (con sesión; máximo diario por cuenta)' })
  contact(@CurrentAuth() auth: AuthContext, @Param('id', { schema: postIdSchema }) id: number): Promise<ContactResponse> {
    return this.posts.contact(id, auth);
  }

  @Post(':id/interest')
  @HttpCode(204)
  @Throttle({ default: CONTACT_LIMIT })
  @ApiCookieAuth()
  @ApiOperation({ summary: '"Me interesa": comparte mi celular y un mensaje con quien publicó' })
  addInterest(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: postIdSchema }) id: number,
    @Body({ schema: postInterestSchema }) body: PostInterestInput,
  ): Promise<void> {
    return this.posts.addInterest(id, auth, body);
  }

  @Delete(':id/interest')
  @HttpCode(204)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Retirar mi "Me interesa"' })
  withdrawInterest(@CurrentAuth() auth: AuthContext, @Param('id', { schema: postIdSchema }) id: number): Promise<void> {
    return this.posts.withdrawInterest(id, auth);
  }
}
