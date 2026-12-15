import { AttendanceStatus } from '@prisma/client';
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
