import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private firebaseInitialized = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const projectId = this.config.get<string>('FIREBASE_PROJECT_ID');
    const clientEmail = this.config.get<string>('FIREBASE_CLIENT_EMAIL');
    const privateKey = this.config.get<string>('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n');

    if (projectId && clientEmail && privateKey && !projectId.startsWith('your_')) {
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
        });
      }
      this.firebaseInitialized = true;
    } else {
      this.logger.warn('Firebase FCM credentials not configured; push notifications will be logged only.');
    }
  }

  async notifyUser(params: {
    userId: string;
    title: string;
    body: string;
    type: string;
    entityId?: string;
    data?: Record<string, string>;
  }) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: params.userId,
        title: params.title,
        body: params.body,
        type: params.type,
        entityId: params.entityId,
      },
    });

    const user = await this.prisma.employee.findUnique({
      where: { id: params.userId },
      select: { fcmTokens: true },
    });

    if (user?.fcmTokens?.length) {
      await this.sendPush(
        user.fcmTokens,
        params.title,
        params.body,
        {
          type: params.type,
          entityId: params.entityId || '',
          ...(params.data || {}),
        },
        params.userId,
      );
    }

    return notification;
  }

  async sendPush(
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, string>,
    ownerUserId?: string,
  ) {
    if (!tokens.length) return;
    if (!this.firebaseInitialized) {
      this.logger.debug(`[FCM Mock] To ${tokens.length} device(s): ${title} - ${body}`);
      return;
    }
    try {
      const response = await admin.messaging().sendEachForMulticast({
        tokens,
        notification: { title, body },
        data,
        android: {
          priority: 'high',
          notification: {
            channelId: 'tasks',
            sound: 'default',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
            },
          },
        },
      });

      const invalidTokens: string[] = [];
      response.responses.forEach((res, idx) => {
        if (!res.success) {
          const code = res.error?.code;
          if (
            code === 'messaging/registration-token-not-registered' ||
            code === 'messaging/invalid-registration-token'
          ) {
            invalidTokens.push(tokens[idx]);
          }
        }
      });

      if (invalidTokens.length && ownerUserId) {
        await this.pruneInvalidTokens(ownerUserId, invalidTokens);
      }
    } catch (error) {
      this.logger.error('Failed to send FCM push notification', error);
    }
  }

  private async pruneInvalidTokens(userId: string, invalidTokens: string[]) {
    try {
      const user = await this.prisma.employee.findUnique({
        where: { id: userId },
        select: { fcmTokens: true },
      });
      if (!user?.fcmTokens?.length) return;
      const cleaned = user.fcmTokens.filter((t) => !invalidTokens.includes(t));
      await this.prisma.employee.update({
        where: { id: userId },
        data: { fcmTokens: cleaned },
      });
      this.logger.log(`Pruned ${invalidTokens.length} invalid FCM token(s) for user ${userId}`);
    } catch (error) {
      this.logger.error('Failed to prune invalid FCM tokens', error);
    }
  }

  async getMyNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(id: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
  }

  async markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }
}
