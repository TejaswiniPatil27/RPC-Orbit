"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const reports_service_1 = require("./reports.service");
describe('ReportsService — Dashboard Summary', () => {
    it('counts WORK_FROM_HOME employees as present without double-counting in absent', async () => {
        const mockPrisma = {
            employee: { count: jest.fn().mockResolvedValue(5) },
            attendanceRecord: {
                findMany: jest.fn().mockResolvedValue([
                    { status: client_1.AttendanceStatus.PRESENT, isLate: false },
                    { status: client_1.AttendanceStatus.WORK_FROM_HOME, isLate: false },
                    { status: client_1.AttendanceStatus.WORK_FROM_HOME, isLate: true },
                    { status: client_1.AttendanceStatus.LEAVE, isLate: false },
                ]),
            },
            leaveRequest: { count: jest.fn().mockResolvedValue(0) },
            attendanceCorrectionRequest: { count: jest.fn().mockResolvedValue(0) },
            wfhRequest: { count: jest.fn().mockResolvedValue(0) },
            task: { count: jest.fn().mockResolvedValue(0) },
            holiday: { findMany: jest.fn().mockResolvedValue([]) },
        };
        const service = new reports_service_1.ReportsService(mockPrisma);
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
                leaveType: client_1.LeaveType.PAID,
                startDate: new Date('2026-12-05T00:00:00.000Z'),
                endDate: new Date('2026-12-06T00:00:00.000Z'),
                totalDays: 2,
                status: client_1.RequestStatus.APPROVED,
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
                leaveType: client_1.LeaveType.HALF_DAY,
                startDate: new Date('2026-12-10T00:00:00.000Z'),
                endDate: new Date('2026-12-10T00:00:00.000Z'),
                totalDays: 0.5,
                status: client_1.RequestStatus.PENDING,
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
        const service = new reports_service_1.ReportsService({ leaveRequest: { findMany } });
        const report = await service.getLeaveReport({
            month: '2026-12',
            employeeId: 'e1',
            departmentId: 'd1',
        });
        expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
            where: expect.objectContaining({
                employeeId: 'e1',
                employee: { departmentId: 'd1' },
                startDate: { lte: new Date('2026-12-31T00:00:00.000Z') },
                endDate: { gte: new Date('2026-12-01T00:00:00.000Z') },
            }),
        }));
        expect(report.month).toBe('2026-12');
        expect(report.summary.totalRequests).toBe(2);
        expect(report.summary.approvedDays).toBe(2);
        expect(report.summary.pendingRequests).toBe(1);
        expect(report.summary.byType.PAID).toBe(2);
        expect(report.records[0].department).toBe('Engineering');
    });
    it('throws BadRequestException for invalid month format', async () => {
        const service = new reports_service_1.ReportsService({ leaveRequest: { findMany: jest.fn() } });
        await expect(service.getLeaveReport({ month: '12-2026' })).rejects.toThrow(common_1.BadRequestException);
    });
    it('exports leave report to Excel and PDF buffers', async () => {
        const findMany = jest.fn().mockResolvedValue([]);
        const service = new reports_service_1.ReportsService({ leaveRequest: { findMany } });
        const xlsx = await service.exportLeaveExcel({ month: '2026-12' });
        const pdf = await service.exportLeavePdf({ month: '2026-12' });
        expect(Buffer.isBuffer(xlsx)).toBe(true);
        expect(xlsx.length).toBeGreaterThan(0);
        expect(Buffer.isBuffer(pdf)).toBe(true);
        expect(pdf.length).toBeGreaterThan(0);
    });
});
//# sourceMappingURL=reports.service.spec.js.map