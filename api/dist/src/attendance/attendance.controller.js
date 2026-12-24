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
exports.AttendanceController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const client_1 = require("@prisma/client");
const attendance_service_1 = require("./attendance.service");
const attendance_dto_1 = require("./dto/attendance.dto");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../common/guards/roles.guard");
const roles_decorator_1 = require("../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
let AttendanceController = class AttendanceController {
    attendanceService;
    constructor(attendanceService) {
        this.attendanceService = attendanceService;
    }
    punchIn(user, dto) {
        return this.attendanceService.punchIn(user.id, dto);
    }
    submitDailyWorkStatus(user, dto) {
        return this.attendanceService.submitDailyWorkStatus(user.id, dto);
    }
    punchOut(user, dto) {
        return this.attendanceService.punchOut(user.id, dto);
    }
    getTodayStatus(user) {
        return this.attendanceService.getTodayStatus(user.id);
    }
    getMyAttendance(user, month, year) {
        return this.attendanceService.getMyAttendance(user.id, month ? Number(month) : undefined, year ? Number(year) : undefined);
    }
    getAllAttendance(date, departmentId, employeeId) {
        return this.attendanceService.getAllAttendance({ date, departmentId, employeeId });
    }
    getGeofences() {
        return this.attendanceService.getGeofences();
    }
    createGeofence(dto, user) {
        return this.attendanceService.createGeofence(dto, user.id);
    }
    updateGeofence(id, dto, user) {
        return this.attendanceService.updateGeofence(id, dto, user.id);
    }
    deleteGeofence(id, user) {
        return this.attendanceService.deleteGeofence(id, user.id);
    }
    getWeeklyOffs() {
        return this.attendanceService.getWeeklyOffs();
    }
    updateWeeklyOff(dayOfWeek, isWeeklyOff, user) {
        return this.attendanceService.updateWeeklyOff(Number(dayOfWeek), isWeeklyOff, user.id);
    }
    requestCorrection(user, dto) {
        return this.attendanceService.requestCorrection(user.id, dto);
    }
    getCorrectionRequests(status) {
        return this.attendanceService.getCorrectionRequests(status);
    }
    reviewCorrection(id, body, user) {
        return this.attendanceService.reviewCorrection(id, body.status, body.remarks, user.id);
    }
    requestWfh(user, dto) {
        return this.attendanceService.requestWfh(user.id, dto);
    }
    getWfhRequests(status) {
        return this.attendanceService.getWfhRequests(status);
    }
    reviewWfh(id, body, user) {
        return this.attendanceService.reviewWfh(id, body.status, body.remarks, user.id);
    }
};
exports.AttendanceController = AttendanceController;
__decorate([
    (0, common_1.Post)('punch-in'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, attendance_dto_1.PunchInDto]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "punchIn", null);
__decorate([
    (0, common_1.Post)('daily-work-status'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, attendance_dto_1.SubmitDailyWorkStatusDto]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "submitDailyWorkStatus", null);
__decorate([
    (0, common_1.Post)('punch-out'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, attendance_dto_1.PunchOutDto]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "punchOut", null);
__decorate([
    (0, common_1.Get)('today'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "getTodayStatus", null);
__decorate([
    (0, common_1.Get)('my'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)('month')),
    __param(2, (0, common_1.Query)('year')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number, Number]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "getMyAttendance", null);
__decorate([
    (0, common_1.Get)('all'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT, client_1.UserRole.ACCOUNTS),
    __param(0, (0, common_1.Query)('date')),
    __param(1, (0, common_1.Query)('departmentId')),
    __param(2, (0, common_1.Query)('employeeId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "getAllAttendance", null);
__decorate([
    (0, common_1.Get)('geofences'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "getGeofences", null);
__decorate([
    (0, common_1.Post)('geofences'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [attendance_dto_1.CreateGeofenceDto, Object]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "createGeofence", null);
__decorate([
    (0, common_1.Patch)('geofences/:id'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, attendance_dto_1.UpdateGeofenceDto, Object]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "updateGeofence", null);
__decorate([
    (0, common_1.Delete)('geofences/:id'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "deleteGeofence", null);
__decorate([
    (0, common_1.Get)('weekly-offs'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "getWeeklyOffs", null);
__decorate([
    (0, common_1.Patch)('weekly-offs/:dayOfWeek'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR),
    __param(0, (0, common_1.Param)('dayOfWeek')),
    __param(1, (0, common_1.Body)('isWeeklyOff')),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Boolean, Object]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "updateWeeklyOff", null);
__decorate([
    (0, common_1.Post)('corrections'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, attendance_dto_1.RequestCorrectionDto]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "requestCorrection", null);
__decorate([
    (0, common_1.Get)('corrections'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "getCorrectionRequests", null);
__decorate([
    (0, common_1.Patch)('corrections/:id/review'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "reviewCorrection", null);
__decorate([
    (0, common_1.Post)('wfh'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, attendance_dto_1.RequestWfhDto]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "requestWfh", null);
__decorate([
    (0, common_1.Get)('wfh'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT),
    __param(0, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "getWfhRequests", null);
__decorate([
    (0, common_1.Patch)('wfh/:id/review'),
    (0, roles_decorator_1.Roles)(client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", void 0)
], AttendanceController.prototype, "reviewWfh", null);
exports.AttendanceController = AttendanceController = __decorate([
    (0, swagger_1.ApiTags)('Attendance'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)('attendance'),
    __metadata("design:paramtypes", [attendance_service_1.AttendanceService])
], AttendanceController);
//# sourceMappingURL=attendance.controller.js.map