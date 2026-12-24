import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
export declare class SettingsService {
    private readonly prisma;
    private readonly audit;
    constructor(prisma: PrismaService, audit: AuditService);
    getDepartments(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        description: string | null;
        isActive: boolean;
    }[]>;
    createDepartment(name: string, description?: string, actorId?: string): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        description: string | null;
        isActive: boolean;
    }>;
    getDesignations(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        isActive: boolean;
    }[]>;
    createDesignation(name: string, actorId?: string): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        isActive: boolean;
    }>;
    getAnnouncements(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        createdAt: Date;
        isActive: boolean;
        title: string;
        content: string;
    }[]>;
    createAnnouncement(title: string, content: string, actorId?: string): Promise<{
        id: string;
        createdAt: Date;
        isActive: boolean;
        title: string;
        content: string;
    }>;
}
