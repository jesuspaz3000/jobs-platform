import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AdminPostListQuery,
  adminPostListQuerySchema,
  type AdminPostListResponse,
  type AdminPostStatusInput,
  adminPostStatusSchema,
  postIdSchema,
  type PostResponse,
} from '@jobs/contracts';
import { CurrentAuth } from '../../shared/http/current-auth.decorator.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { Roles } from '../../shared/http/roles.decorator.js';
import { PostsService } from './posts.service.js';

// Moderación de avisos (moderadores y administradores; a los demás la ruta les responde 404).
@ApiTags('admin')
@ApiCookieAuth()
@Roles('ADMIN', 'MODERATOR')
@Controller('admin/posts')
export class AdminPostsController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  @ApiOperation({ summary: 'Todos los avisos (?status=&q=&page=)' })
  list(@Query({ schema: adminPostListQuerySchema }) query: AdminPostListQuery): Promise<AdminPostListResponse> {
    return this.posts.adminList(query);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Dar de baja (HIDDEN) o restaurar (ACTIVE) un aviso' })
  setStatus(
    @CurrentAuth() auth: AuthContext,
    @Param('id', { schema: postIdSchema }) id: number,
    @Body({ schema: adminPostStatusSchema }) body: AdminPostStatusInput,
  ): Promise<PostResponse> {
    return this.posts.adminSetStatus(id, body.status, auth);
  }
}
