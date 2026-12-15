import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { MailboxStatus, UserRole } from '@prisma/client';
import { RoleEmailsService } from './role-emails.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Role Emails')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
@Controller('role-emails')
export class RoleEmailsController {
  constructor(private readonly roleEmailsService: RoleEmailsService) {}

  @Get()
  findAll() {
    return this.roleEmailsService.findAll();
  }

  @Post(':id/reassign')
  reassign(
    @Param('id') id: string,
    @Body()
    body: {
      newEmployeeId: string | null;
      effectiveDate: string;
      reason: string;
      mailboxStatus?: MailboxStatus;
    },
    @CurrentUser() user: AuthUser,
  ) {
    return this.roleEmailsService.reassign(id, body, user.id);
  }
}
