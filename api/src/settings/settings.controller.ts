import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { SettingsService } from './settings.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Settings & Master Data')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get('departments')
  getDepartments() {
    return this.settingsService.getDepartments();
  }

  @Post('departments')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  createDepartment(
    @Body() body: { name: string; description?: string },
    @CurrentUser() user: AuthUser,
  ) {
    return this.settingsService.createDepartment(body.name, body.description, user.id);
  }

  @Get('designations')
  getDesignations() {
    return this.settingsService.getDesignations();
  }

  @Post('designations')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  createDesignation(@Body('name') name: string, @CurrentUser() user: AuthUser) {
    return this.settingsService.createDesignation(name, user.id);
  }

  @Get('announcements')
  getAnnouncements() {
    return this.settingsService.getAnnouncements();
  }

  @Post('announcements')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  createAnnouncement(
    @Body() body: { title: string; content: string },
    @CurrentUser() user: AuthUser,
  ) {
    return this.settingsService.createAnnouncement(body.title, body.content, user.id);
  }
}
