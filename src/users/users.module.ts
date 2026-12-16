
import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { UsersRepository } from './repositories/users.repository';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [UsersController],
  providers: [
    UsersRepository,
    UsersService,
  ],
  exports: [
    UsersRepository,
    UsersService,
  ],
})
export class UsersModule {}
