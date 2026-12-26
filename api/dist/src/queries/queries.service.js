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
exports.QueriesService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
const ADMIN_ROLES = [
    client_1.UserRole.SUPER_ADMIN,
    client_1.UserRole.ADMIN_HR,
    client_1.UserRole.MANAGEMENT,
];
const QUERY_INCLUDE = {
    department: { select: { id: true, name: true } },
    raisedBy: {
        select: {
            id: true,
            employeeCode: true,
            fullName: true,
            department: { select: { id: true, name: true } },
        },
    },
    resolvedBy: {
        select: {
            id: true,
            employeeCode: true,
            fullName: true,
        },
    },
};
let QueriesService = class QueriesService {
    prisma;
    audit;
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    isAdmin(role) {
        return ADMIN_ROLES.includes(role);
    }
    async create(dto, userId) {
        const department = await this.prisma.department.findFirst({
            where: { id: dto.departmentId, isActive: true },
        });
        if (!department) {
            throw new common_1.NotFoundException('Department not found or inactive');
        }
        const created = await this.prisma.query.create({
            data: {
                description: dto.description.trim(),
                departmentId: dto.departmentId,
                raisedById: userId,
                status: client_1.QueryStatus.OPEN,
            },
            include: QUERY_INCLUDE,
        });
        await this.audit.log({
            actorId: userId,
            action: 'CREATE_QUERY',
            entityType: 'Query',
            entityId: created.id,
            after: {
                departmentId: created.departmentId,
                status: created.status,
            },
        });
        return created;
    }
    async findAll(user, filters) {
        const admin = this.isAdmin(user.role);
        const andConditions = [];
        if (filters.status) {
            andConditions.push({ status: filters.status });
        }
        if (filters.search?.trim()) {
            const term = filters.search.trim();
            andConditions.push({
                OR: [
                    { description: { contains: term, mode: 'insensitive' } },
                    { resolutionNote: { contains: term, mode: 'insensitive' } },
                    { raisedBy: { fullName: { contains: term, mode: 'insensitive' } } },
                    { raisedBy: { employeeCode: { contains: term, mode: 'insensitive' } } },
                ],
            });
        }
        if (filters.scope === 'mine') {
            andConditions.push({ raisedById: user.id });
        }
        else if (filters.scope === 'department') {
            if (!user.departmentId) {
                return [];
            }
            andConditions.push({ departmentId: user.departmentId });
        }
        else if (!admin) {
            const visibilityOr = [{ raisedById: user.id }];
            if (user.departmentId) {
                visibilityOr.push({ departmentId: user.departmentId });
            }
            andConditions.push({ OR: visibilityOr });
        }
        if (admin && filters.departmentId) {
            andConditions.push({ departmentId: filters.departmentId });
        }
        const where = andConditions.length > 0 ? { AND: andConditions } : {};
        return this.prisma.query.findMany({
            where,
            include: QUERY_INCLUDE,
            orderBy: { createdAt: 'desc' },
        });
    }
    async findOne(id, user) {
        const query = await this.prisma.query.findUnique({
            where: { id },
            include: QUERY_INCLUDE,
        });
        if (!query) {
            throw new common_1.NotFoundException('Query not found');
        }
        const canView = this.isAdmin(user.role) ||
            query.raisedById === user.id ||
            (Boolean(user.departmentId) && query.departmentId === user.departmentId);
        if (!canView) {
            throw new common_1.ForbiddenException('You do not have access to this query');
        }
        return query;
    }
    async resolve(id, dto, user) {
        const existing = await this.prisma.query.findUnique({
            where: { id },
        });
        if (!existing) {
            throw new common_1.NotFoundException('Query not found');
        }
        const canResolve = this.isAdmin(user.role) ||
            (Boolean(user.departmentId) && existing.departmentId === user.departmentId);
        if (!canResolve) {
            throw new common_1.ForbiddenException('Only admins or employees of the target department can resolve this query');
        }
        const nextStatus = dto.status ?? client_1.QueryStatus.RESOLVED;
        const isResolved = nextStatus === client_1.QueryStatus.RESOLVED;
        const updated = await this.prisma.query.update({
            where: { id },
            data: {
                status: nextStatus,
                resolutionNote: dto.resolutionNote !== undefined
                    ? dto.resolutionNote.trim() || null
                    : existing.resolutionNote,
                resolvedById: isResolved ? user.id : null,
                resolvedAt: isResolved ? new Date() : null,
            },
            include: QUERY_INCLUDE,
        });
        await this.audit.log({
            actorId: user.id,
            action: 'RESOLVE_QUERY',
            entityType: 'Query',
            entityId: id,
            before: {
                status: existing.status,
                resolutionNote: existing.resolutionNote,
            },
            after: {
                status: updated.status,
                resolutionNote: updated.resolutionNote,
                resolvedById: updated.resolvedById,
            },
        });
        return updated;
    }
};
exports.QueriesService = QueriesService;
exports.QueriesService = QueriesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], QueriesService);
//# sourceMappingURL=queries.service.js.map