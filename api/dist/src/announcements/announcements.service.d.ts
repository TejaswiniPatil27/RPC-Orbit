import { AnnouncementPriority } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateAnnouncementDto, UpdateAnnouncementDto } from './dto/announcement.dto';
export declare class AnnouncementsService {
    private readonly prisma;
    private readonly audit;
    private readonly notifications;
    constructor(prisma: PrismaService, audit: AuditService, notifications: NotificationsService);
    create(dto: CreateAnnouncementDto, actorId: string): Promise<{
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
    private broadcastToActiveEmployees;
    findAllAdmin(filters: {
        status?: 'active' | 'inactive' | 'expired' | 'all';
        priority?: AnnouncementPriority;
        search?: string;
    }): Promise<({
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
    findAllForEmployee(employeeId: string): Promise<{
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
    update(id: string, dto: UpdateAnnouncementDto, actorId: string): Promise<{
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
    remove(id: string, actorId: string): Promise<{
        deleted: boolean;
        id: string;
    }>;
    markRead(id: string, employeeId: string): Promise<{
        success: boolean;
    }>;
    markAllRead(employeeId: string): Promise<{
        markedCount: number;
    }>;
}
