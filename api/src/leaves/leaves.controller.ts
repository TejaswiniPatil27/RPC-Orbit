import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequestStatus, UserRole } from '@prisma/client';
import { LeavesService } from './leaves.service';
import { ApplyLeaveDto, CreateHolidayDto, UpdateLeaveRuleDto } from './dto/leave.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Leaves & Holidays')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('leaves')
export class LeavesController {
  constructor(private readonly leavesService: LeavesService) {}

  @Get('balance')
  getMyBalance(@CurrentUser() user: AuthUser) {
    return this.leavesService.getMyBalance(user.id);
  }

  @Post('apply')
  applyLeave(@CurrentUser() user: AuthUser, @Body() dto: ApplyLeaveDto) {
    return this.leavesService.applyLeave(user.id, dto);
  }

  @Get('my')
  getMyLeaves(@CurrentUser() user: AuthUser) {
    return this.leavesService.getMyLeaves(user.id);
  }

  @Get()
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  getAllLeaves(@Query('status') status?: RequestStatus) {
    return this.leavesService.getAllLeaves(status);
  }

  @Patch(':id/review')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  reviewLeave(
    @Param('id') id: string,
    @Body() body: { status: RequestStatus; remarks: string },
    @CurrentUser() user: AuthUser,
  ) {
    return this.leavesService.reviewLeave(id, body.status, body.remarks, user.id);
  }

  @Get('rules')
  getLeaveRules() {
    return this.leavesService.getLeaveRules();
  }

  @Patch('rules')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  updateLeaveRules(@Body() dto: UpdateLeaveRuleDto, @CurrentUser() user: AuthUser) {
    return this.leavesService.updateLeaveRules(dto, user.id);
  }

  @Get('holidays')
  getHolidays(@Query('year') year?: number) {
    return this.leavesService.getHolidays(year);
  }

  @Post('holidays')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  createHoliday(@Body() dto: CreateHolidayDto, @CurrentUser() user: AuthUser) {
    return this.leavesService.createHoliday(dto, user.id);
  }

  @Delete('holidays/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  deleteHoliday(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.leavesService.deleteHoliday(id, user.id);
  }
}
