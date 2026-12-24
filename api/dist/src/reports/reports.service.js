"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");
const prisma_service_1 = require("../prisma/prisma.service");
let ReportsService = class ReportsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getDashboardSummary() {
        const now = new Date();
        const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
        const [totalActiveEmployees, todayRecords, pendingLeaves, pendingCorrections, pendingWfh, pendingTasks, overdueTasks, upcomingHolidays,] = await Promise.all([
            this.prisma.employee.count({ where: { employmentStatus: client_1.EmploymentStatus.ACTIVE } }),
            this.prisma.attendanceRecord.findMany({ where: { date: today } }),
            this.prisma.leaveRequest.count({ where: { status: client_1.RequestStatus.PENDING } }),
            this.prisma.attendanceCorrectionRequest.count({ where: { status: client_1.RequestStatus.PENDING } }),
            this.prisma.wfhRequest.count({ where: { status: client_1.RequestStatus.PENDING } }),
            this.prisma.task.count({ where: { status: { in: [client_1.TaskStatus.NOT_STARTED, client_1.TaskStatus.IN_PROGRESS] } } }),
            this.prisma.task.count({
                where: {
                    status: { in: [client_1.TaskStatus.NOT_STARTED, client_1.TaskStatus.IN_PROGRESS] },
                    dueDate: { lt: now },
                },
            }),
            this.prisma.holiday.findMany({
                where: { date: { gte: today }, isActive: true },
                orderBy: { date: 'asc' },
                take: 5,
            }),
        ]);
        const wfh = todayRecords.filter((r) => r.status === client_1.AttendanceStatus.WORK_FROM_HOME).length;
        const present = todayRecords.filter((r) => r.status === client_1.AttendanceStatus.PRESENT || r.status === client_1.AttendanceStatus.WORK_FROM_HOME).length;
        const onLeave = todayRecords.filter((r) => r.status === client_1.AttendanceStatus.LEAVE).length;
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
    async exportAttendanceExcel(startDate, endDate) {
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
    async exportAttendancePdf(startDate, endDate) {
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
            const chunks = [];
            doc.on('data', (chunk) => chunks.push(chunk));
            doc.on('end', () => resolve(Buffer.concat(chunks)));
            doc.fontSize(16).text('RPC Orbit — Attendance Report', { align: 'center' });
            doc.fontSize(10).text(`Period: ${startDate} to ${endDate}`, { align: 'center' });
            doc.moveDown();
            for (const r of records) {
                doc
                    .fontSize(9)
                    .text(`${r.date.toISOString().slice(0, 10)} | ${r.employee.employeeCode} ${r.employee.fullName} | ${r.status} | Mode: ${r.punchInMode || '-'} | Mins: ${r.workingMinutes} | Late: ${r.isLate ? 'Yes' : 'No'}`);
            }
            doc.end();
        });
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ReportsService);
//# sourceMappingURL=reports.service.js.map