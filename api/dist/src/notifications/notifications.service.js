"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var NotificationsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const admin = require("firebase-admin");
const prisma_service_1 = require("../prisma/prisma.service");
let NotificationsService = NotificationsService_1 = class NotificationsService {
    prisma;
    config;
    logger = new common_1.Logger(NotificationsService_1.name);
    firebaseInitialized = false;
    constructor(prisma, config) {
        this.prisma = prisma;
        this.config = config;
        const projectId = this.config.get('FIREBASE_PROJECT_ID');
        const clientEmail = this.config.get('FIREBASE_CLIENT_EMAIL');
        const privateKey = this.config.get('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n');
        if (projectId && clientEmail && privateKey && !projectId.startsWith('your_')) {
            if (!admin.apps.length) {
                admin.initializeApp({
                    credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
                });
            }
            this.firebaseInitialized = true;
        }
        else {
            this.logger.warn('Firebase FCM credentials not configured; push notifications will be logged only.');
        }
    }
    async notifyUser(params) {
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
                ...(params.data || {}),
            }, params.userId);
        }
        return notification;
    }
    async sendPush(tokens, title, body, data, ownerUserId) {
        if (!tokens.length)
            return;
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
            const invalidTokens = [];
            response.responses.forEach((res, idx) => {
                if (!res.success) {
                    const code = res.error?.code;
                    if (code === 'messaging/registration-token-not-registered' ||
                        code === 'messaging/invalid-registration-token') {
                        invalidTokens.push(tokens[idx]);
                    }
                }
            });
            if (invalidTokens.length && ownerUserId) {
                await this.pruneInvalidTokens(ownerUserId, invalidTokens);
            }
        }
        catch (error) {
            this.logger.error('Failed to send FCM push notification', error);
        }
    }
    async pruneInvalidTokens(userId, invalidTokens) {
        try {
            const user = await this.prisma.employee.findUnique({
                where: { id: userId },
                select: { fcmTokens: true },
            });
            if (!user?.fcmTokens?.length)
                return;
            const cleaned = user.fcmTokens.filter((t) => !invalidTokens.includes(t));
            await this.prisma.employee.update({
                where: { id: userId },
                data: { fcmTokens: cleaned },
            });
            this.logger.log(`Pruned ${invalidTokens.length} invalid FCM token(s) for user ${userId}`);
        }
        catch (error) {
            this.logger.error('Failed to prune invalid FCM tokens', error);
        }
    }
    async getMyNotifications(userId) {
        return this.prisma.notification.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
    }
    async markRead(id, userId) {
        return this.prisma.notification.updateMany({
            where: { id, userId },
            data: { isRead: true },
        });
    }
    async markAllRead(userId) {
        return this.prisma.notification.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true },
        });
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = NotificationsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map