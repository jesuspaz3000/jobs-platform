import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/database/database.module.js';
import { ContactsModule } from '../contacts/index.js';
import { MediaModule } from '../media/index.js';
import { ProfilesController } from './profiles.controller.js';
import { PublicProfilesController } from './public-profiles.controller.js';
import { ProfilesRepository } from './profiles.repository.js';
import { ProfilesService } from './profiles.service.js';

@Module({
  imports: [DatabaseModule, MediaModule, ContactsModule],
  controllers: [ProfilesController, PublicProfilesController],
  providers: [ProfilesRepository, ProfilesService],
})
export class ProfilesModule {}
