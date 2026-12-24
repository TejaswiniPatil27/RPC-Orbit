import { BadRequestException } from '@nestjs/common';
import { AttendanceStatus, LeaveType, RequestStatus } from '@prisma/client';
import { ReportsService } from './reports.service';

describe('ReportsService — Dashboard Summary', () => {
  it('counts WORK_FROM_HOME employees as present without double-counting in absent', async () => {
    const mockPrisma: any = {
      employee: { count: jest.fn().mockResolvedValue(5) },
      attendanceRecord: {
        findMany: jest.fn().mockResolvedValue([
          { status: AttendanceStatus.PRESENT, isLate: false },
          { status: AttendanceStatus.WORK_FROM_HOME, isLate: false },
          { status: AttendanceStatus.WORK_FROM_HOME, isLate: true },
          { status: AttendanceStatus.LEAVE, isLate: false },
        ]),
      },
      leaveRequest: { count: jest.fn().mockResolvedValue(0) },
      attendanceCorrectionRequest: { count: jest.fn().mockResolvedValue(0) },
      wfhRequest: { count: jest.fn().mockResolvedValue(0) },
      task: { count: jest.fn().mockResolvedValue(0) },
      holiday: { findMany: jest.fn().mockResolvedValue([]) },
    };

    const service = new ReportsService(mockPrisma);
    const summary = await service.getDashboardSummary();

    expect(summary.totalActiveEmployees).toBe(5);
    expect(summary.present).toBe(3);
    expect(summary.workFromHome).toBe(2);
    expect(summary.onLeave).toBe(1);
    expect(summary.absent).toBe(1);
    expect(summary.late).toBe(1);
  });
});

describe('ReportsService — Leave Reports', () => {
  it('filters leaves by month, employeeId, and departmentId and aggregates approved days', async () => {
    const findMany = jest.fn().mockResolvedValue([
      {
        id: 'l1',
        leaveType: LeaveType.PAID,
        startDate: new Date('2026-12-05T00:00:00.000Z'),
        endDate: new Date('2026-12-06T00:00:00.000Z'),
        totalDays: 2,
        status: RequestStatus.APPROVED,
        isSickLeave: false,
        isSandwichFlagged: false,
        reason: 'Family event',
        reviewRemarks: 'Approved',
        employee: {
          id: 'e1',
          employeeCode: 'RPC001',
          fullName: 'Alice',
          department: { name: 'Engineering' },
        },
      },
      {
        id: 'l2',
        leaveType: LeaveType.HALF_DAY,
        startDate: new Date('2026-12-10T00:00:00.000Z'),
        endDate: new Date('2026-12-10T00:00:00.000Z'),
        totalDays: 0.5,
        status: RequestStatus.PENDING,
        isSickLeave: false,
        isSandwichFlagged: false,
        reason: 'Doctor visit',
        reviewRemarks: null,
        employee: {
          id: 'e1',
          employeeCode: 'RPC001',
          fullName: 'Alice',
          department: { name: 'Engineering' },
        },
      },
    ]);

    const service = new ReportsService({ leaveRequest: { findMany } } as any);
    const report = await service.getLeaveReport({
      month: '2026-12',
      employeeId: 'e1',
      departmentId: 'd1',
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          employeeId: 'e1',
          employee: { departmentId: 'd1' },
          startDate: { lte: new Date('2026-12-31T00:00:00.000Z') },
          endDate: { gte: new Date('2026-12-01T00:00:00.000Z') },
        }),
      }),
    );
    expect(report.month).toBe('2026-12');
    expect(report.summary.totalRequests).toBe(2);
    expect(report.summary.approvedDays).toBe(2);
    expect(report.summary.pendingRequests).toBe(1);
    expect(report.summary.byType.PAID).toBe(2);
    expect(report.records[0].department).toBe('Engineering');
  });

  it('throws BadRequestException for invalid month format', async () => {
    const service = new ReportsService({ leaveRequest: { findMany: jest.fn() } } as any);
    await expect(service.getLeaveReport({ month: '12-2026' })).rejects.toThrow(BadRequestException);
  });

  it('exports leave report to Excel and PDF buffers', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const service = new ReportsService({ leaveRequest: { findMany } } as any);

    const xlsx = await service.exportLeaveExcel({ month: '2026-12' });
    const pdf = await service.exportLeavePdf({ month: '2026-12' });

    expect(Buffer.isBuffer(xlsx)).toBe(true);
    expect(xlsx.length).toBeGreaterThan(0);
    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.length).toBeGreaterThan(0);
  });
});
