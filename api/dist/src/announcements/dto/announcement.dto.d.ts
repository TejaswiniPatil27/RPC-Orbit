import { AnnouncementPriority } from '@prisma/client';
export declare class CreateAnnouncementDto {
    title: string;
    content: string;
    priority?: AnnouncementPriority;
    isPinned?: boolean;
    isActive?: boolean;
    expiresAt?: string | null;
    sendPush?: boolean;
}
export declare class UpdateAnnouncementDto {
    title?: string;
    content?: string;
    priority?: AnnouncementPriority;
    isPinned?: boolean;
    isActive?: boolean;
    expiresAt?: string | null;
}
