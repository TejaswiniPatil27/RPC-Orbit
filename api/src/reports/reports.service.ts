import { BadRequestException, Injectable } from '@nestjs/common';
import { AttendanceStatus, EmploymentStatus, LeaveType, RequestStatus, TaskStatus } from '@prisma/client';
import * as ExcelJS from 'exceljs';
import * as PDFDocument from 'pdfkit';
import { PrismaService } from '../prisma/prisma.service';

export interface LeaveReportFilter {
  month?: string;
  employeeId?: string;
  departmentId?: string;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboardSummary() {
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

    const [
      totalActiveEmployees,
      todayRecords,
      pendingLeaves,
      pendingCorrections,
      pendingWfh,
      pendingTasks,
      overdueTasks,
      upcomingHolidays,
    ] = await Promise.all([
      this.prisma.employee.count({ where: { employmentStatus: EmploymentStatus.ACTIVE } }),
      this.prisma.attendanceRecord.findMany({ where: { date: today } }),
      this.prisma.leaveRequest.count({ where: { status: RequestStatus.PENDING } }),
      this.prisma.attendanceCorrectionRequest.count({ where: { status: RequestStatus.PENDING } }),
      this.prisma.wfhRequest.count({ where: { status: RequestStatus.PENDING } }),
      this.prisma.task.count({ where: { status: { in: [TaskStatus.NOT_STARTED, TaskStatus.IN_PROGRESS] } } }),
      this.prisma.task.count({
        where: {
          status: { in: [TaskStatus.NOT_STARTED, TaskStatus.IN_PROGRESS] },
          dueDate: { lt: now },
        },
      }),
      this.prisma.holiday.findMany({
        where: { date: { gte: today }, isActive: true },
        orderBy: { date: 'asc' },
        take: 5,
      }),
    ]);

    const wfh = todayRecords.filter((r) => r.status === AttendanceStatus.WORK_FROM_HOME).length;
    const present = todayRecords.filter(
      (r) => r.status === AttendanceStatus.PRESENT || r.status === AttendanceStatus.WORK_FROM_HOME,
    ).length;
    const onLeave = todayRecords.filter((r) => r.status === AttendanceStatus.LEAVE).length;
    const late = todayRecords.filter((r) => r.isLate).length;
    const absent = Math.max(0, totalActiveEmployees - (present + onLeave));

    return {
      date: today,
      totalActiveEmployees,
      present,
      absent,
      onLeave,
      workFromHome: wfh,
      late,
      pendingTasks,
      overdueTasks,
      pendingApprovals: pendingLeaves + pendingCorrections + pendingWfh,
      pendingLeaves,
      pendingCorrections,
      pendingWfh,
      upcomingHolidays,
    };
  }

  async exportAttendanceExcel(startDate: string, endDate: string): Promise<Buffer> {
    const records = await this.prisma.attendanceRecord.findMany({
      where: {
        date: {
          gte: new Date(`${startDate}T00:00:00.000Z`),
          lte: new Date(`${endDate}T00:00:00.000Z`),
        },
      },
      include: {
        employee: {
          select: {
            employeeCode: true,
            fullName: true,
            department: { select: { name: true } },
          },
        },
        dailyWorkStatus: { select: { summary: true } },
      },
      orderBy: [{ date: 'desc' }, { employee: { employeeCode: 'asc' } }],
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Attendance Report');
    sheet.columns = [
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Emp ID', key: 'empCode', width: 12 },
      { header: 'Name', key: 'name', width: 24 },
      { header: 'Department', key: 'dept', width: 18 },
      { header: 'Status', key: 'status', width: 16 },
      { header: 'Mode', key: 'mode', width: 14 },
      { header: 'Punch In', key: 'punchIn', width: 22 },
      { header: 'Punch Out', key: 'punchOut', width: 22 },
      { header: 'Working Mins', key: 'mins', width: 14 },
      { header: 'Late', key: 'late', width: 10 },
      { header: 'Daily Work Status', key: 'workStatus', width: 40 },
    ];

    for (const r of records) {
      sheet.addRow({
        date: r.date.toISOString().slice(0, 10),
        empCode: r.employee.employeeCode,
        name: r.employee.fullName,
        dept: r.employee.department?.name || '-',
        status: r.status,
        mode: r.punchInMode || '-',
        punchIn: r.punchInTime ? r.punchInTime.toISOString() : '-',
        punchOut: r.punchOutTime ? r.punchOutTime.toISOString() : '-',
        mins: r.workingMinutes,
        late: r.isLate ? `Yes (${r.lateMinutes}m)` : 'No',
        workStatus: r.dailyWorkStatus?.summary || '-',
      });
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  async exportAttendancePdf(startDate: string, endDate: string): Promise<Buffer> {
    const records = await this.prisma.attendanceRecord.findMany({
      where: {
        date: {
          gte: new Date(`${startDate}T00:00:00.000Z`),
          lte: new Date(`${endDate}T00:00:00.000Z`),
        },
      },
      include: {
        employee: { select: { employeeCode: true, fullName: true } },
      },
      orderBy: [{ date: 'desc' }],
      take: 200,
    });

    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 40 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.fontSize(16).text('RPC Orbit — Attendance Report', { align: 'center' });
      doc.fontSize(10).text(`Period: ${startDate} to ${endDate}`, { align: 'center' });
      doc.moveDown();

      for (const r of records) {
        doc
          .fontSize(9)
          .text(
            `${r.date.toISOString().slice(0, 10)} | ${r.employee.employeeCode} ${r.employee.fullName} | ${r.status} | Mode: ${r.punchInMode || '-'} | Mins: ${r.workingMinutes} | Late: ${r.isLate ? 'Yes' : 'No'}`,
          );
      }

      doc.end();
    });
  }

  private resolveMonthRange(month?: string) {
    const resolved = month || new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(resolved)) {
      throw new BadRequestException('Invalid month format. Expected YYYY-MM.');
    }
    const [yearStr, monStr] = resolved.split('-');
    const year = Number(yearStr);
    const mon = Number(monStr);
    const monthStart = new Date(Date.UTC(year, mon - 1, 1));
    const monthEnd = new Date(Date.UTC(year, mon, 0));
    return { month: resolved, monthStart, monthEnd };
  }

  private async fetchLeaveReportData(filter: LeaveReportFilter) {
    const { month, monthStart, monthEnd } = this.resolveMonthRange(filter.month);

    const leaves = await this.prisma.leaveRequest.findMany({
      where: {
        startDate: { lte: monthEnd },
        endDate: { gte: monthStart },
        ...(filter.employeeId ? { employeeId: filter.employeeId } : {}),
        ...(filter.departmentId ? { employee: { departmentId: filter.departmentId } } : {}),
      },
      include: {
        employee: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: [{ startDate: 'desc' }, { employee: { employeeCode: 'asc' } }],
    });

    const byType = {
      [LeaveType.PAID]: 0,
      [LeaveType.UNPAID]: 0,
      [LeaveType.HALF_DAY]: 0,
    };
    let approvedDays = 0;
    let pendingRequests = 0;
    let rejectedRequests = 0;

    for (const l of leaves) {
      if (l.status === RequestStatus.APPROVED) {
        approvedDays += l.totalDays;
        byType[l.leaveType] = (byType[l.leaveType] || 0) + l.totalDays;
      } else if (l.status === RequestStatus.PENDING) {
        pendingRequests += 1;
      } else if (l.status === RequestStatus.REJECTED) {
        rejectedRequests += 1;
      }
    }

    const records = leaves.map((l) => ({
      id: l.id,
      employeeId: l.employee.id,
      employeeCode: l.employee.employeeCode,
      employeeName: l.employee.fullName,
      department: l.employee.department?.name || '-',
      leaveType: l.leaveType,
      startDate: l.startDate.toISOString().slice(0, 10),
      endDate: l.endDate.toISOString().slice(0, 10),
      totalDays: l.totalDays,
      status: l.status,
      isSickLeave: l.isSickLeave,
      isSandwichFlagged: l.isSandwichFlagged,
      reason: l.reason,
      reviewRemarks: l.reviewRemarks || '-',
    }));

    return {
      month,
      summary: {
        totalRequests: leaves.length,
        approvedDays,
        pendingRequests,
        rejectedRequests,
        byType,
      },
      records,
    };
  }

  async getLeaveReport(filter: LeaveReportFilter) {
    return this.fetchLeaveReportData(filter);
  }

  async exportLeaveExcel(filter: LeaveReportFilter): Promise<Buffer> {
    const report = await this.fetchLeaveReportData(filter);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Leave Report');
    sheet.columns = [
      { header: 'Emp ID', key: 'employeeCode', width: 12 },
      { header: 'Name', key: 'employeeName', width: 24 },
      { header: 'Department', key: 'department', width: 18 },
      { header: 'Type', key: 'leaveType', width: 12 },
      { header: 'Start Date', key: 'startDate', width: 14 },
      { header: 'End Date', key: 'endDate', width: 14 },
      { header: 'Days', key: 'totalDays', width: 10 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Sick', key: 'isSickLeave', width: 8 },
      { header: 'Sandwich', key: 'isSandwichFlagged', width: 10 },
      { header: 'Reason', key: 'reason', width: 32 },
      { header: 'Remarks', key: 'reviewRemarks', width: 28 },
    ];

    for (const r of report.records) {
      sheet.addRow({
        ...r,
        isSickLeave: r.isSickLeave ? 'Yes' : 'No',
        isSandwichFlagged: r.isSandwichFlagged ? 'Yes' : 'No',
      });
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  async exportLeavePdf(filter: LeaveReportFilter): Promise<Buffer> {
    const report = await this.fetchLeaveReportData(filter);

    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 40 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.fontSize(16).text('RPC Orbit — Leave Report', { align: 'center' });
      doc
        .fontSize(10)
        .text(
          `Month: ${report.month} | Total Requests: ${report.summary.totalRequests} | Approved Days: ${report.summary.approvedDays}`,
          { align: 'center' },
        );
      doc.moveDown();

      for (const r of report.records) {
        doc
          .fontSize(9)
          .text(
            `${r.employeeCode} ${r.employeeName} (${r.department}) | ${r.leaveType} | ${r.startDate} to ${r.endDate} (${r.totalDays}d) | ${r.status}`,
          );
      }

      doc.end();
    });
  }
}
