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
exports.AuditService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_context_1 = require("./audit-context");
let AuditService = class AuditService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    resolveIpAddress(explicitIp) {
        const ctx = audit_context_1.auditContextStorage.getStore();
        const ip = explicitIp || ctx?.ipAddress;
        const platform = ctx?.platform;
        if (platform && ip)
            return `[${platform}] ${ip}`;
        if (platform)
            return `[${platform}]`;
        return ip;
    }
    async log(entry) {
        return this.prisma.auditLog.create({
            data: {
                actorId: entry.actorId,
                action: entry.action,
                entityType: entry.entityType,
                entityId: entry.entityId,
                before: entry.before ? entry.before : undefined,
                after: entry.after ? entry.after : undefined,
                ipAddress: this.resolveIpAddress(entry.ipAddress),
            },
        });
    }
    async findAll(params) {
        const where = {
            entityType: params.entityType || undefined,
            action: params.action ? { contains: params.action, mode: 'insensitive' } : undefined,
            actorId: params.actorId || undefined,
        };
        if (params.platform) {
            where.ipAddress = { startsWith: `[${params.platform.toLowerCase()}]` };
        }
        if (params.from || params.to) {
            where.createdAt = {
                gte: params.from ? new Date(`${params.from}T00:00:00.000Z`) : undefined,
                lte: params.to ? new Date(`${params.to}T23:59:59.999Z`) : undefined,
            };
        }
        if (params.search?.trim()) {
            const q = params.search.trim();
            where.OR = [
                { action: { contains: q, mode: 'insensitive' } },
                { entityType: { contains: q, mode: 'insensitive' } },
                { entityId: { contains: q, mode: 'insensitive' } },
                { actor: { fullName: { contains: q, mode: 'insensitive' } } },
                { actor: { employeeCode: { contains: q, mode: 'insensitive' } } },
            ];
        }
        const parsedLimit = params.limit ? Math.min(Math.max(Number(params.limit), 1), 500) : 200;
        return this.prisma.auditLog.findMany({
            where,
            include: {
                actor: {
                    select: { id: true, employeeCode: true, fullName: true, role: true },
                },
            },
            orderBy: { createdAt: 'desc' },
            take: Number.isFinite(parsedLimit) ? parsedLimit : 200,
        });
    }
};
exports.AuditService = AuditService;
exports.AuditService = AuditService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AuditService);
//# sourceMappingURL=audit.service.js.map