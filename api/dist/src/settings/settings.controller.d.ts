import { SettingsService } from './settings.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class SettingsController {
    private readonly settingsService;
    constructor(settingsService: SettingsService);
    getDepartments(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        updatedAt: Date;
        name: string;
        createdAt: Date;
        description: string | null;
        isActive: boolean;
    }[]>;
    createDepartment(body: {
        name: string;
        description?: string;
    }, user: AuthUser): Promise<{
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
    createDesignation(name: string, user: AuthUser): Promise<{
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
    createAnnouncement(body: {
        title: string;
        content: string;
    }, user: AuthUser): Promise<{
        id: string;
        createdAt: Date;
        isActive: boolean;
        title: string;
        content: string;
    }>;
}
