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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const reports_service_1 = require("./reports.service");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../common/guards/roles.guard");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
let ReportsController = class ReportsController {
    reportsService;
    constructor(reportsService) {
        this.reportsService = reportsService;
    }
    getDashboardSummary() {
        return this.reportsService.getDashboardSummary();
    }
    async exportExcel(startDate, endDate, res) {
        const start = startDate || new Date().toISOString().slice(0, 10);
        const end = endDate || start;
        const buffer = await this.reportsService.exportAttendanceExcel(start, end);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="rpc-orbit-attendance-${start}-${end}.xlsx"`);
        res.send(buffer);
    }
    async exportPdf(startDate, endDate, res) {
        const start = startDate || new Date().toISOString().slice(0, 10);
        const end = endDate || start;
        const buffer = await this.reportsService.exportAttendancePdf(start, end);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="rpc-orbit-attendance-${start}-${end}.pdf"`);
        res.send(buffer);
    }
    getLeaveReport(month, employeeId, departmentId) {
        return this.reportsService.getLeaveReport({ month, employeeId, departmentId });
    }
    async exportLeaveExcel(month, employeeId, departmentId, res) {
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
    async exportLeavePdf(month, employeeId, departmentId, res) {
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
};
exports.ReportsController = ReportsController;
__decorate([
    (0, common_1.Get)('dashboard'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "getDashboardSummary", null);
__decorate([
    (0, common_1.Get)('attendance/excel'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT, client_1.UserRole.ACCOUNTS),
    __param(0, (0, common_1.Query)('startDate')),
    __param(1, (0, common_1.Query)('endDate')),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportExcel", null);
__decorate([
    (0, common_1.Get)('attendance/pdf'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT, client_1.UserRole.ACCOUNTS),
    __param(0, (0, common_1.Query)('startDate')),
    __param(1, (0, common_1.Query)('endDate')),
    __param(2, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportPdf", null);
__decorate([
    (0, common_1.Get)('leaves'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT, client_1.UserRole.ACCOUNTS),
    __param(0, (0, common_1.Query)('month')),
    __param(1, (0, common_1.Query)('employeeId')),
    __param(2, (0, common_1.Query)('departmentId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "getLeaveReport", null);
__decorate([
    (0, common_1.Get)('leaves/excel'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT, client_1.UserRole.ACCOUNTS),
    __param(0, (0, common_1.Query)('month')),
    __param(1, (0, common_1.Query)('employeeId')),
    __param(2, (0, common_1.Query)('departmentId')),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportLeaveExcel", null);
__decorate([
    (0, common_1.Get)('leaves/pdf'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT, client_1.UserRole.ACCOUNTS),
    __param(0, (0, common_1.Query)('month')),
    __param(1, (0, common_1.Query)('employeeId')),
    __param(2, (0, common_1.Query)('departmentId')),
    __param(3, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, Object]),
    __metadata("design:returntype", Promise)
], ReportsController.prototype, "exportLeavePdf", null);
exports.ReportsController = ReportsController = __decorate([
    (0, swagger_1.ApiTags)('Reports & Dashboard'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)('reports'),
    __metadata("design:paramtypes", [reports_service_1.ReportsService])
], ReportsController);
//# sourceMappingURL=reports.controller.js.map