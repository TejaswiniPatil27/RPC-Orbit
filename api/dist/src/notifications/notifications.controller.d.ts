import { NotificationsService } from './notifications.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class NotificationsController {
    private readonly notificationsService;
    constructor(notificationsService: NotificationsService);
    getMine(user: AuthUser): Promise<{
        id: string;
        createdAt: Date;
        entityId: string | null;
        title: string;
        body: string;
        type: string;
        isRead: boolean;
        userId: string;
    }[]>;
    markRead(id: string, user: AuthUser): Promise<import(".prisma/client").Prisma.BatchPayload>;
    markAllRead(user: AuthUser): Promise<import(".prisma/client").Prisma.BatchPayload>;
}
