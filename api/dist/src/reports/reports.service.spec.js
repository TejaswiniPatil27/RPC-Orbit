"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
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
//# sourceMappingURL=reports.service.spec.js.map