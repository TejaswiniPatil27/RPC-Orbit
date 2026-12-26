import { AnnouncementPriority } from '@prisma/client';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { AnnouncementsService } from './announcements.service';
import { CreateAnnouncementDto, UpdateAnnouncementDto } from './dto/announcement.dto';
export declare class AnnouncementsController {
    private readonly announcementsService;
    constructor(announcementsService: AnnouncementsService);
    create(dto: CreateAnnouncementDto, user: AuthUser): Promise<{
        _count: {
            reads: number;
        };
        createdBy: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
    } & {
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
    findAllAdmin(status?: 'active' | 'inactive' | 'expired' | 'all', priority?: AnnouncementPriority, search?: string): Promise<({
        _count: {
            reads: number;
        };
        createdBy: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
    } & {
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
    })[]>;
    findAllForEmployee(user: AuthUser): Promise<{
        unreadCount: number;
        items: {
            isRead: boolean;
            readAt: Date;
            createdBy: {
                id: string;
                employeeCode: string;
                fullName: string;
            } | null;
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
        }[];
    }>;
    markAllRead(user: AuthUser): Promise<{
        markedCount: number;
    }>;
    markRead(id: string, user: AuthUser): Promise<{
        success: boolean;
    }>;
    update(id: string, dto: UpdateAnnouncementDto, user: AuthUser): Promise<{
        _count: {
            reads: number;
        };
        createdBy: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
    } & {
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
    remove(id: string, user: AuthUser): Promise<{
        deleted: boolean;
        id: string;
    }>;
}
