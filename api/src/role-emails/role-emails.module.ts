import { Module } from '@nestjs/common';
import { RoleEmailsService } from './role-emails.service';
import { RoleEmailsController } from './role-emails.controller';

@Module({
  controllers: [RoleEmailsController],
  providers: [RoleEmailsService],
})
export class RoleEmailsModule {}
