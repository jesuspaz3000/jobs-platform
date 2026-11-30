import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { postIdSchema, type PostListQuery, postListQuerySchema, type PostListResponse, type PostResponse } from '@jobs/contracts';
import { OptionalAuth } from '../../shared/http/current-auth.decorator.js';
import { Public } from '../../shared/http/public.decorator.js';
import type { AuthContext } from '../../shared/http/request-context.js';
import { PostsService } from './posts.service.js';

// Avisos públicos: cualquiera puede mirar sin registrarse.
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
}
