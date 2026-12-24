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
exports.DocumentsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const s3_service_1 = require("../s3/s3.service");
const audit_service_1 = require("../audit/audit.service");
let DocumentsService = class DocumentsService {
    prisma;
    s3;
    audit;
    constructor(prisma, s3, audit) {
        this.prisma = prisma;
        this.s3 = s3;
        this.audit = audit;
    }
    async getUploadUrl(fileName, mimeType, folder = 'documents') {
        const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
        const key = `${folder}/${Date.now()}-${sanitized}`;
        return this.s3.getUploadPresignedUrl(key, mimeType);
    }
    async createRecord(dto, uploadedById) {
        const doc = await this.prisma.document.create({
            data: {
                title: dto.title,
                category: dto.category,
                s3Key: dto.s3Key,
                mimeType: dto.mimeType,
                sizeBytes: dto.sizeBytes,
                employeeId: dto.employeeId,
                departmentId: dto.departmentId,
                uploadedById,
                allowedRoles: dto.allowedRoles || [client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT],
                versions: {
                    create: {
                        versionNumber: 1,
                        s3Key: dto.s3Key,
                    },
                },
            },
            include: { versions: true },
        });
        await this.audit.log({
            actorId: uploadedById,
            action: 'UPLOAD_DOCUMENT',
            entityType: 'Document',
            entityId: doc.id,
            after: doc,
        });
        return doc;
    }
    async findAll(user, category) {
        const adminRoles = [client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT];
        const isAdminOrMgmt = adminRoles.includes(user.role);
        return this.prisma.document.findMany({
            where: {
                category: category || undefined,
                OR: isAdminOrMgmt
                    ? undefined
                    : [
                        { employeeId: user.id },
                        { allowedRoles: { has: user.role } },
                    ],
            },
            include: {
                employee: { select: { id: true, employeeCode: true, fullName: true } },
                department: { select: { id: true, name: true } },
                uploadedBy: { select: { id: true, fullName: true } },
                versions: { orderBy: { versionNumber: 'desc' } },
            },
            orderBy: { createdAt: 'desc' },
        });
    }
    async getDownloadUrl(id, user) {
        const doc = await this.prisma.document.findUnique({ where: { id } });
        if (!doc)
            throw new common_1.NotFoundException('Document not found');
        const adminRoles = [client_1.UserRole.SUPER_ADMIN, client_1.UserRole.ADMIN_HR, client_1.UserRole.MANAGEMENT];
        const canAccess = adminRoles.includes(user.role) ||
            doc.employeeId === user.id ||
            doc.allowedRoles.includes(user.role);
        if (!canAccess) {
            throw new common_1.ForbiddenException('You do not have permission to access this document');
        }
        return this.s3.getDownloadPresignedUrl(doc.s3Key);
    }
};
exports.DocumentsService = DocumentsService;
exports.DocumentsService = DocumentsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        s3_service_1.S3Service,
        audit_service_1.AuditService])
], DocumentsService);
//# sourceMappingURL=documents.service.js.map