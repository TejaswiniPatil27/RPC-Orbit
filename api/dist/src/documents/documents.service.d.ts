import { DocumentCategory, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { AuditService } from '../audit/audit.service';
export declare class DocumentsService {
    private readonly prisma;
    private readonly s3;
    private readonly audit;
    constructor(prisma: PrismaService, s3: S3Service, audit: AuditService);
    getUploadUrl(fileName: string, mimeType: string, folder?: string): Promise<{
        s3Key: string;
        uploadUrl: string;
    }>;
    createRecord(dto: {
        title: string;
        category: DocumentCategory;
        s3Key: string;
        mimeType: string;
        sizeBytes: number;
        employeeId?: string;
        departmentId?: string;
        allowedRoles?: UserRole[];
    }, uploadedById: string): Promise<{
        versions: {
            id: string;
            s3Key: string;
            versionNumber: number;
            uploadedAt: Date;
            documentId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        employeeId: string | null;
        title: string;
        category: import(".prisma/client").$Enums.DocumentCategory;
        allowedRoles: import(".prisma/client").$Enums.UserRole[];
        currentVersion: number;
        s3Key: string;
        mimeType: string;
        sizeBytes: number;
        uploadedById: string;
    }>;
    findAll(user: {
        id: string;
        role: string;
    }, category?: DocumentCategory): Promise<({
        department: {
            id: string;
            name: string;
        } | null;
        employee: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
        uploadedBy: {
            id: string;
            fullName: string;
        };
        versions: {
            id: string;
            s3Key: string;
            versionNumber: number;
            uploadedAt: Date;
            documentId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        employeeId: string | null;
        title: string;
        category: import(".prisma/client").$Enums.DocumentCategory;
        allowedRoles: import(".prisma/client").$Enums.UserRole[];
        currentVersion: number;
        s3Key: string;
        mimeType: string;
        sizeBytes: number;
        uploadedById: string;
    })[]>;
    getDownloadUrl(id: string, user: {
        id: string;
        role: string;
    }): Promise<{
        s3Key: string;
        downloadUrl: string;
    }>;
}
