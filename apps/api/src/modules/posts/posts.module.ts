import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/database/database.module.js';
import { ContactsModule } from '../contacts/index.js';
import { MediaModule } from '../media/index.js';
import { AdminPostsController } from './admin-posts.controller.js';
import { MyPostsController } from './my-posts.controller.js';
import { PostsController } from './posts.controller.js';
import { PostsRepository } from './posts.repository.js';
import { PostsService } from './posts.service.js';

@Module({
  imports: [DatabaseModule, MediaModule, ContactsModule],
  controllers: [PostsController, MyPostsController, AdminPostsController],
  providers: [PostsRepository, PostsService],
})
export class PostsModule {}
