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
exports.RoleEmailsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
let RoleEmailsService = class RoleEmailsService {
    prisma;
    audit;
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async findAll() {
        return this.prisma.roleEmail.findMany({
            include: {
                department: { select: { id: true, name: true } },
                currentEmployee: { select: { id: true, employeeCode: true, fullName: true } },
                assignments: {
                    include: {
                        employee: { select: { id: true, employeeCode: true, fullName: true } },
                        authorizedBy: { select: { id: true, employeeCode: true, fullName: true } },
                    },
                    orderBy: { actionAt: 'desc' },
                    take: 10,
                },
            },
            orderBy: { email: 'asc' },
        });
    }
    async reassign(roleEmailId, payload, actorId) {
        const existing = await this.prisma.roleEmail.findUnique({ where: { id: roleEmailId } });
        if (!existing)
            throw new common_1.NotFoundException('Role email not found');
        const status = payload.mailboxStatus || (payload.newEmployeeId ? client_1.MailboxStatus.ACTIVE : client_1.MailboxStatus.REASSIGNED);
        const updated = await this.prisma.$transaction(async (tx) => {
            const re = await tx.roleEmail.update({
                where: { id: roleEmailId },
                data: {
                    currentEmployeeId: payload.newEmployeeId,
                    status,
                },
            });
            await tx.roleEmailAssignment.create({
                data: {
                    roleEmailId,
                    employeeId: payload.newEmployeeId,
                    previousEmployeeId: existing.currentEmployeeId,
                    effectiveDate: new Date(payload.effectiveDate),
                    reason: payload.reason,
                    authorizedById: actorId,
                    mailboxStatus: status,
                },
            });
            return re;
        });
        await this.audit.log({
            actorId,
            action: 'REASSIGN_ROLE_EMAIL',
            entityType: 'RoleEmail',
            entityId: roleEmailId,
            before: { currentEmployeeId: existing.currentEmployeeId, status: existing.status },
            after: { currentEmployeeId: payload.newEmployeeId, status, reason: payload.reason },
        });
        return updated;
    }
};
exports.RoleEmailsService = RoleEmailsService;
exports.RoleEmailsService = RoleEmailsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], RoleEmailsService);
//# sourceMappingURL=role-emails.service.js.map