import { SettingsService } from './settings.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class SettingsController {
    private readonly settingsService;
    constructor(settingsService: SettingsService);
    getDepartments(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    createDepartment(body: {
        name: string;
        description?: string;
    }, user: AuthUser): Promise<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getDesignations(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    createDesignation(name: string, user: AuthUser): Promise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getAnnouncements(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        priority: import(".prisma/client").$Enums.AnnouncementPriority;
        createdById: string | null;
        content: string;
        isPinned: boolean;
        expiresAt: Date | null;
    }[]>;
    createAnnouncement(body: {
        title: string;
        content: string;
    }, user: AuthUser): Promise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
        title: string;
        priority: import(".prisma/client").$Enums.AnnouncementPriority;
        createdById: string | null;
        content: string;
        isPinned: boolean;
        expiresAt: Date | null;
    }>;
}
