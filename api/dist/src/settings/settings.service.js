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
exports.SettingsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
let SettingsService = class SettingsService {
    prisma;
    audit;
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    getDepartments() {
        return this.prisma.department.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
    }
    async createDepartment(name, description, actorId) {
        const created = await this.prisma.department.create({ data: { name, description } });
        await this.audit.log({
            actorId,
            action: 'CREATE_DEPARTMENT',
            entityType: 'Department',
            entityId: created.id,
            after: created,
        });
        return created;
    }
    getDesignations() {
        return this.prisma.designation.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
    }
    async createDesignation(name, actorId) {
        const created = await this.prisma.designation.create({ data: { name } });
        await this.audit.log({
            actorId,
            action: 'CREATE_DESIGNATION',
            entityType: 'Designation',
            entityId: created.id,
            after: created,
        });
        return created;
    }
    getAnnouncements() {
        return this.prisma.announcement.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } });
    }
    async createAnnouncement(title, content, actorId) {
        const created = await this.prisma.announcement.create({ data: { title, content } });
        await this.audit.log({
            actorId,
            action: 'CREATE_ANNOUNCEMENT',
            entityType: 'Announcement',
            entityId: created.id,
            after: created,
        });
        return created;
    }
};
exports.SettingsService = SettingsService;
exports.SettingsService = SettingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], SettingsService);
//# sourceMappingURL=settings.service.js.map