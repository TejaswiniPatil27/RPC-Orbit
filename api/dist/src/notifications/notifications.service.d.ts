import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
export declare class NotificationsService {
    private readonly prisma;
    private readonly config;
    private readonly logger;
    private firebaseInitialized;
    constructor(prisma: PrismaService, config: ConfigService);
    notifyUser(params: {
        userId: string;
        title: string;
        body: string;
        type: string;
        entityId?: string;
        data?: Record<string, string>;
    }): Promise<{
        id: string;
        createdAt: Date;
        entityId: string | null;
        title: string;
        body: string;
        type: string;
        isRead: boolean;
        userId: string;
    }>;
    sendPush(tokens: string[], title: string, body: string, data?: Record<string, string>, ownerUserId?: string): Promise<void>;
    private pruneInvalidTokens;
    getMyNotifications(userId: string): Promise<{
        id: string;
        createdAt: Date;
        entityId: string | null;
        title: string;
        body: string;
        type: string;
        isRead: boolean;
        userId: string;
    }[]>;
    markRead(id: string, userId: string): Promise<import(".prisma/client").Prisma.BatchPayload>;
    markAllRead(userId: string): Promise<import(".prisma/client").Prisma.BatchPayload>;
}
