import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { UserRole } from '@prisma/client';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@ApiTags('Reports & Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('dashboard')
  getDashboardSummary() {
    return this.reportsService.getDashboardSummary();
  }

  @Get('attendance/excel')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT, UserRole.ACCOUNTS)
  async exportExcel(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Res() res: Response,
  ) {
    const start = startDate || new Date().toISOString().slice(0, 10);
    const end = endDate || start;
    const buffer = await this.reportsService.exportAttendanceExcel(start, end);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="rpc-orbit-attendance-${start}-${end}.xlsx"`);
    res.send(buffer);
  }

  @Get('attendance/pdf')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT, UserRole.ACCOUNTS)
  async exportPdf(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Res() res: Response,
  ) {
    const start = startDate || new Date().toISOString().slice(0, 10);
    const end = endDate || start;
    const buffer = await this.reportsService.exportAttendancePdf(start, end);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="rpc-orbit-attendance-${start}-${end}.pdf"`);
    res.send(buffer);
  }

  @Get('leaves')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT, UserRole.ACCOUNTS)
  getLeaveReport(
    @Query('month') month?: string,
    @Query('employeeId') employeeId?: string,
    @Query('departmentId') departmentId?: string,
  ) {
    return this.reportsService.getLeaveReport({ month, employeeId, departmentId });
  }

  @Get('leaves/excel')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT, UserRole.ACCOUNTS)
  async exportLeaveExcel(
    @Query('month') month: string,
    @Query('employeeId') employeeId: string,
    @Query('departmentId') departmentId: string,
    @Res() res: Response,
  ) {
    const resolvedMonth = month || new Date().toISOString().slice(0, 7);
    const buffer = await this.reportsService.exportLeaveExcel({
      month: resolvedMonth,
      employeeId,
      departmentId,
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="rpc-orbit-leaves-${resolvedMonth}.xlsx"`);
    res.send(buffer);
  }

  @Get('leaves/pdf')
  @Roles(UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT, UserRole.ACCOUNTS)
  async exportLeavePdf(
    @Query('month') month: string,
    @Query('employeeId') employeeId: string,
    @Query('departmentId') departmentId: string,
    @Res() res: Response,
  ) {
    const resolvedMonth = month || new Date().toISOString().slice(0, 7);
    const buffer = await this.reportsService.exportLeavePdf({
      month: resolvedMonth,
      employeeId,
      departmentId,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="rpc-orbit-leaves-${resolvedMonth}.pdf"`);
    res.send(buffer);
  }
}
