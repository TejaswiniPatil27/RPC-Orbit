import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequestStatus, UserRole } from '@prisma/client';
import { AttendanceService } from './attendance.service';
import {
  PunchInDto,
  PunchOutDto,
  SubmitDailyWorkStatusDto,
  CreateGeofenceDto,
  UpdateGeofenceDto,
  RequestCorrectionDto,
  RequestWfhDto,
} from './dto/attendance.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('punch-in')
  punchIn(@CurrentUser() user: AuthUser, @Body() dto: PunchInDto) {
    return this.attendanceService.punchIn(user.id, dto);
  }

  @Post('daily-work-status')
  submitDailyWorkStatus(@CurrentUser() user: AuthUser, @Body() dto: SubmitDailyWorkStatusDto) {
    return this.attendanceService.submitDailyWorkStatus(user.id, dto);
  }

  @Post('punch-out')
  punchOut(@CurrentUser() user: AuthUser, @Body() dto: PunchOutDto) {
    return this.attendanceService.punchOut(user.id, dto);
  }

  @Get('today')
  getTodayStatus(@CurrentUser() user: AuthUser) {
    return this.attendanceService.getTodayStatus(user.id);
  }

  @Get('my')
  getMyAttendance(
    @CurrentUser() user: AuthUser,
    @Query('month') month?: number,
    @Query('year') year?: number,
  ) {
    return this.attendanceService.getMyAttendance(user.id, month ? Number(month) : undefined, year ? Number(year) : undefined);
  }

  @Get('all')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT, UserRole.ACCOUNTS)
  getAllAttendance(
    @Query('date') date?: string,
    @Query('departmentId') departmentId?: string,
    @Query('employeeId') employeeId?: string,
  ) {
    return this.attendanceService.getAllAttendance({ date, departmentId, employeeId });
  }

  @Get('geofences')
  getGeofences() {
    return this.attendanceService.getGeofences();
  }

  @Post('geofences')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  createGeofence(@Body() dto: CreateGeofenceDto, @CurrentUser() user: AuthUser) {
    return this.attendanceService.createGeofence(dto, user.id);
  }

  @Patch('geofences/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  updateGeofence(
    @Param('id') id: string,
    @Body() dto: UpdateGeofenceDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.attendanceService.updateGeofence(id, dto, user.id);
  }

  @Delete('geofences/:id')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  deleteGeofence(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.attendanceService.deleteGeofence(id, user.id);
  }

  @Get('weekly-offs')
  getWeeklyOffs() {
    return this.attendanceService.getWeeklyOffs();
  }

  @Patch('weekly-offs/:dayOfWeek')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR)
  updateWeeklyOff(
    @Param('dayOfWeek') dayOfWeek: string,
    @Body('isWeeklyOff') isWeeklyOff: boolean,
    @CurrentUser() user: AuthUser,
  ) {
    return this.attendanceService.updateWeeklyOff(Number(dayOfWeek), isWeeklyOff, user.id);
  }

  @Post('corrections')
  requestCorrection(@CurrentUser() user: AuthUser, @Body() dto: RequestCorrectionDto) {
    return this.attendanceService.requestCorrection(user.id, dto);
  }

  @Get('corrections')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  getCorrectionRequests(@Query('status') status?: RequestStatus) {
    return this.attendanceService.getCorrectionRequests(status);
  }

  @Patch('corrections/:id/review')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  reviewCorrection(
    @Param('id') id: string,
    @Body() body: { status: RequestStatus; remarks: string },
    @CurrentUser() user: AuthUser,
  ) {
    return this.attendanceService.reviewCorrection(id, body.status, body.remarks, user.id);
  }

  @Post('wfh')
  requestWfh(@CurrentUser() user: AuthUser, @Body() dto: RequestWfhDto) {
    return this.attendanceService.requestWfh(user.id, dto);
  }

  @Get('wfh')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  getWfhRequests(@Query('status') status?: RequestStatus) {
    return this.attendanceService.getWfhRequests(status);
  }

  @Patch('wfh/:id/review')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT)
  reviewWfh(
    @Param('id') id: string,
    @Body() body: { status: RequestStatus; remarks: string },
    @CurrentUser() user: AuthUser,
  ) {
    return this.attendanceService.reviewWfh(id, body.status, body.remarks, user.id);
  }
}
