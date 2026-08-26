import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/module.prisma';
import { UsersService } from './users.service';

@Module({
  imports: [PrismaModule],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}