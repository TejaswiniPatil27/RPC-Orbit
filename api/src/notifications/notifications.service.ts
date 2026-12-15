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
      await this.sendPush(user.fcmTokens, params.title, params.body, {
        type: params.type,
        entityId: params.entityId || '',
      });
    }

    return notification;
  }

  async sendPush(tokens: string[], title: string, body: string, data?: Record<string, string>) {
    if (!this.firebaseInitialized) {
      this.logger.debug(`[FCM Mock] To ${tokens.length} device(s): ${title} - ${body}`);
      return;
    }
    try {
      await admin.messaging().sendEachForMulticast({
        tokens,
        notification: { title, body },
        data,
      });
    } catch (error) {
      this.logger.error('Failed to send FCM push notification', error);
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
