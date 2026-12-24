import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { DocumentCategory, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
    private readonly audit: AuditService,
  ) {}

  async getUploadUrl(fileName: string, mimeType: string, folder = 'documents') {
    const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `${folder}/${Date.now()}-${sanitized}`;
    return this.s3.getUploadPresignedUrl(key, mimeType);
  }

  async createRecord(
    dto: {
      title: string;
      category: DocumentCategory;
      s3Key: string;
      mimeType: string;
      sizeBytes: number;
      employeeId?: string;
      departmentId?: string;
      allowedRoles?: UserRole[];
    },
    uploadedById: string,
  ) {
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
        allowedRoles: dto.allowedRoles || [UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT],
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

  async findAll(user: { id: string; role: string }, category?: DocumentCategory) {
    const adminRoles: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT];
    const isAdminOrMgmt = adminRoles.includes(user.role as UserRole);

    return this.prisma.document.findMany({
      where: {
        category: category || undefined,
        OR: isAdminOrMgmt
          ? undefined
          : [
              { employeeId: user.id },
              { allowedRoles: { has: user.role as UserRole } },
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

  async getDownloadUrl(id: string, user: { id: string; role: string }) {
    const doc = await this.prisma.document.findUnique({ where: { id } });
    if (!doc) throw new NotFoundException('Document not found');

    const adminRoles: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.ADMIN_HR, UserRole.MANAGEMENT];
    const canAccess =
      adminRoles.includes(user.role as UserRole) ||
      doc.employeeId === user.id ||
      doc.allowedRoles.includes(user.role as UserRole);

    if (!canAccess) {
      throw new ForbiddenException('You do not have permission to access this document');
    }

    return this.s3.getDownloadPresignedUrl(doc.s3Key);
  }
}
