"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const schedule_1 = require("@nestjs/schedule");
const throttler_1 = require("@nestjs/throttler");
const prisma_module_1 = require("./prisma/prisma.module");
const audit_module_1 = require("./audit/audit.module");
const s3_module_1 = require("./s3/s3.module");
const notifications_module_1 = require("./notifications/notifications.module");
const auth_module_1 = require("./auth/auth.module");
const employees_module_1 = require("./employees/employees.module");
const role_emails_module_1 = require("./role-emails/role-emails.module");
const attendance_module_1 = require("./attendance/attendance.module");
const leaves_module_1 = require("./leaves/leaves.module");
const tasks_module_1 = require("./tasks/tasks.module");
const documents_module_1 = require("./documents/documents.module");
const reports_module_1 = require("./reports/reports.module");
const settings_module_1 = require("./settings/settings.module");
const queries_module_1 = require("./queries/queries.module");
const announcements_module_1 = require("./announcements/announcements.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            schedule_1.ScheduleModule.forRoot(),
            throttler_1.ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
            prisma_module_1.PrismaModule,
            audit_module_1.AuditModule,
            s3_module_1.S3Module,
            notifications_module_1.NotificationsModule,
            auth_module_1.AuthModule,
            employees_module_1.EmployeesModule,
            role_emails_module_1.RoleEmailsModule,
            attendance_module_1.AttendanceModule,
            leaves_module_1.LeavesModule,
            tasks_module_1.TasksModule,
            documents_module_1.DocumentsModule,
            reports_module_1.ReportsModule,
            settings_module_1.SettingsModule,
            queries_module_1.QueriesModule,
            announcements_module_1.AnnouncementsModule,
        ],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map