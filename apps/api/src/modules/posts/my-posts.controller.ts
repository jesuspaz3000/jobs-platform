import { Body, Controller, Delete, Get, Header, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  postIdSchema,
  type MyPostStatusInput,
  myPostStatusSchema,
  type PostInput,
  postInputSchema,
  type PostInterestRow,
  type PostResponse,
} from '@jobs/contracts';
import { CurrentAuth } from '../../shared/http/current-auth.decorator.js';
import { POST_CREATE_LIMIT } from '../../shared/http/rate-limit.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { PostsService } from './posts.service.js';

// "Mis avisos": publicar, editar, pausar, marcar como cubierto, renovar y borrar.
@ApiTags('posts')
@ApiCookieAuth()
@Controller('me/posts')
export class MyPostsController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  @ApiOperation({ summary: 'Mis avisos (todos los estados), los más nuevos primero' })
  list(@CurrentAuth() auth: AuthContext): Promise<PostResponse[]> {
    return this.posts.mine(auth.user.id);
  }

  @Post()
  @Throttle({ default: POST_CREATE_LIMIT })
  @ApiOperation({ summary: 'Publicar un aviso (vence a los 30 días; se puede renovar)' })
  create(@CurrentAuth() auth: AuthContext, @Body({ schema: postInputSchema }) body: PostInput): Promise<PostResponse> {
    return this.posts.create(auth.user.id, body);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Editar un aviso' })
  update(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: postIdSchema }) id: number,
    @Body({ schema: postInputSchema }) body: PostInput,
  ): Promise<PostResponse> {
    return this.posts.update(auth.user.id, id, body);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Pausar, reactivar o marcar como cubierto' })
  setStatus(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: postIdSchema }) id: number,
    @Body({ schema: myPostStatusSchema }) body: MyPostStatusInput,
  ): Promise<PostResponse> {
    return this.posts.setStatus(auth.user.id, id, body.status);
  }

  @Post(':id/renew')
  @HttpCode(200)
  @ApiOperation({ summary: 'Renovar: activo por 30 días más desde hoy' })
  renew(@CurrentAuth() auth: AuthContext, @Param('id', { schema: postIdSchema }) id: number): Promise<PostResponse> {
    return this.posts.renew(auth.user.id, id);
  }

  @Get(':id/interests')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Interesados en mi aviso, con su celular' })
  interests(@CurrentAuth() auth: AuthContext, @Param('id', { schema: postIdSchema }) id: number): Promise<PostInterestRow[]> {
    return this.posts.interests(auth.user.id, id);
  }

  @Post(':id/interests/seen')
  @HttpCode(204)
  @ApiOperation({ summary: 'Marcar como vistos los interesados' })
  markInterestsSeen(@CurrentAuth() auth: AuthContext, @Param('id', { schema: postIdSchema }) id: number): Promise<void> {
    return this.posts.markInterestsSeen(auth.user.id, id);
  }

  @Post(':id/interests/:userId/contacted')
  @HttpCode(204)
  @ApiOperation({ summary: 'Marcar que le escribí a un interesado (no recibe el "ya se cubrió")' })
  markInterestContacted(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: postIdSchema }) id: number,
    @Param('userId', { schema: postIdSchema }) userId: number,
  ): Promise<void> {
    return this.posts.markInterestContacted(auth.user.id, id, userId);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Borrar un aviso' })
  remove(@CurrentAuth() auth: AuthContext, @Param('id', { schema: postIdSchema }) id: number): Promise<void> {
    return this.posts.remove(auth.user.id, id);
  }
}
