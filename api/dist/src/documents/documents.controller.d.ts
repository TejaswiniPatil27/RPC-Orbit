import { DocumentCategory, UserRole } from '@prisma/client';
import { DocumentsService } from './documents.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class DocumentsController {
    private readonly documentsService;
    constructor(documentsService: DocumentsService);
    getUploadUrl(body: {
        fileName: string;
        mimeType: string;
        folder?: string;
    }): Promise<{
        s3Key: string;
        uploadUrl: string;
    }>;
    createRecord(body: {
        title: string;
        category: DocumentCategory;
        s3Key: string;
        mimeType: string;
        sizeBytes: number;
        employeeId?: string;
        departmentId?: string;
        allowedRoles?: UserRole[];
    }, user: AuthUser): Promise<{
        versions: {
            id: string;
            s3Key: string;
            versionNumber: number;
            uploadedAt: Date;
            documentId: string;
        }[];
    } & {
        id: string;
        updatedAt: Date;
        employeeId: string | null;
        createdAt: Date;
        departmentId: string | null;
        title: string;
        category: import(".prisma/client").$Enums.DocumentCategory;
        allowedRoles: import(".prisma/client").$Enums.UserRole[];
        currentVersion: number;
        s3Key: string;
        mimeType: string;
        sizeBytes: number;
        uploadedById: string;
    }>;
    findAll(user: AuthUser, category?: DocumentCategory): Promise<({
        employee: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
        department: {
            id: string;
            name: string;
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
        updatedAt: Date;
        employeeId: string | null;
        createdAt: Date;
        departmentId: string | null;
        title: string;
        category: import(".prisma/client").$Enums.DocumentCategory;
        allowedRoles: import(".prisma/client").$Enums.UserRole[];
        currentVersion: number;
        s3Key: string;
        mimeType: string;
        sizeBytes: number;
        uploadedById: string;
    })[]>;
    getDownloadUrl(id: string, user: AuthUser): Promise<{
        s3Key: string;
        downloadUrl: string;
    }>;
}
