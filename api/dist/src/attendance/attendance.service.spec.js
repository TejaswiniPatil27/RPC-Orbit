"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const common_1 = require("@nestjs/common");
const attendance_service_1 = require("./attendance.service");
describe('AttendanceService — Daily Work Status Punch-Out Gate', () => {
    it('blocks punch-out when dailyWorkStatusSubmitted is false', async () => {
        const mockPrisma = {
            attendanceRecord: {
                findUnique: jest.fn().mockResolvedValue({
                    id: 'rec-1',
                    punchInTime: new Date(),
                    punchOutTime: null,
                    dailyWorkStatusSubmitted: false,
                }),
            },
        };
        const mockAudit = { log: jest.fn() };
        const mockNotifications = { notifyUser: jest.fn() };
        const service = new attendance_service_1.AttendanceService(mockPrisma, mockAudit, mockNotifications);
        await expect(service.punchOut('emp-1', {})).rejects.toThrow(common_1.BadRequestException);
        await expect(service.punchOut('emp-1', {})).rejects.toThrow(/DAILY_WORK_STATUS_REQUIRED/);
    });
    it('allows punch-out when dailyWorkStatusSubmitted is true', async () => {
        const punchInTime = new Date(Date.now() - 3600 * 1000);
        const mockPrisma = {
            attendanceRecord: {
                findUnique: jest.fn().mockResolvedValue({
                    id: 'rec-1',
                    punchInTime,
                    punchOutTime: null,
                    dailyWorkStatusSubmitted: true,
                }),
                update: jest.fn().mockResolvedValue({
                    id: 'rec-1',
                    punchOutTime: new Date(),
                    workingMinutes: 60,
                }),
            },
        };
        const mockAudit = { log: jest.fn() };
        const mockNotifications = { notifyUser: jest.fn() };
        const service = new attendance_service_1.AttendanceService(mockPrisma, mockAudit, mockNotifications);
        const result = await service.punchOut('emp-1', { latitude: 19.076, longitude: 72.8777 });
        expect(result.workingMinutes).toBe(60);
        expect(mockAudit.log).toHaveBeenCalledWith(expect.objectContaining({
            actorId: 'emp-1',
            action: 'ATTENDANCE_PUNCH_OUT',
            entityType: 'Attendance',
            entityId: 'rec-1',
        }));
    });
});
//# sourceMappingURL=attendance.service.spec.js.map