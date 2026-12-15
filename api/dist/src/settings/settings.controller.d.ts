import { SettingsService } from './settings.service';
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
    }): import(".prisma/client").Prisma.Prisma__DepartmentClient<{
        id: string;
        name: string;
        description: string | null;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    getDesignations(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    createDesignation(name: string): import(".prisma/client").Prisma.Prisma__DesignationClient<{
        id: string;
        name: string;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
    getAnnouncements(): import(".prisma/client").Prisma.PrismaPromise<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        title: string;
        content: string;
    }[]>;
    createAnnouncement(body: {
        title: string;
        content: string;
    }): import(".prisma/client").Prisma.Prisma__AnnouncementClient<{
        id: string;
        isActive: boolean;
        createdAt: Date;
        title: string;
        content: string;
    }, never, import("@prisma/client/runtime/library").DefaultArgs>;
}
