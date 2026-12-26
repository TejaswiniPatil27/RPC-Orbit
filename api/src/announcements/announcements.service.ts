import { Injectable, NotFoundException } from '@nestjs/common';
import { AnnouncementPriority, EmploymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateAnnouncementDto, UpdateAnnouncementDto } from './dto/announcement.dto';

@Injectable()
export class AnnouncementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(dto: CreateAnnouncementDto, actorId: string) {
    const isActive = dto.isActive ?? true;
    const created = await this.prisma.announcement.create({
      data: {
        title: dto.title.trim(),
        content: dto.content.trim(),
        priority: dto.priority ?? AnnouncementPriority.NORMAL,
        isPinned: dto.isPinned ?? false,
        isActive,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        createdById: actorId,
      },
      include: {
        createdBy: {
          select: { id: true, fullName: true, employeeCode: true },
        },
        _count: { select: { reads: true } },
      },
    });

    await this.audit.log({
      actorId,
      action: 'CREATE_ANNOUNCEMENT',
      entityType: 'Announcement',
      entityId: created.id,
      after: created,
    });

    if (isActive && (dto.sendPush ?? true)) {
      await this.broadcastToActiveEmployees(created);
    }

    return created;
  }

  private async broadcastToActiveEmployees(announcement: {
    id: string;
    title: string;
    content: string;
    priority: AnnouncementPriority;
  }) {
    const activeEmployees = await this.prisma.employee.findMany({
      where: {
        isLoginEnabled: true,
        employmentStatus: { in: [EmploymentStatus.ACTIVE, EmploymentStatus.ON_NOTICE] },
      },
      select: { id: true, fcmTokens: true },
    });

    if (!activeEmployees.length) return;

    const preview =
      announcement.content.length > 140
        ? `${announcement.content.slice(0, 137)}...`
        : announcement.content;
    const pushTitle =
      announcement.priority === AnnouncementPriority.URGENT
        ? `[URGENT] ${announcement.title}`
        : announcement.title;

    await this.prisma.notification.createMany({
      data: activeEmployees.map((emp) => ({
        userId: emp.id,
        title: pushTitle,
        body: preview,
        type: 'ANNOUNCEMENT',
        entityId: announcement.id,
      })),
    });

    const allTokens = activeEmployees.flatMap((emp) => emp.fcmTokens || []).filter(Boolean);
    const chunkSize = 500;
    for (let i = 0; i < allTokens.length; i += chunkSize) {
      const chunk = allTokens.slice(i, i + chunkSize);
      await this.notifications.sendPush(chunk, pushTitle, preview, {
        type: 'ANNOUNCEMENT',
        entityId: announcement.id,
      });
    }
  }

  async findAllAdmin(filters: {
    status?: 'active' | 'inactive' | 'expired' | 'all';
    priority?: AnnouncementPriority;
    search?: string;
  }) {
    const now = new Date();
    const where: Prisma.AnnouncementWhereInput = {};

    if (filters.priority) {
      where.priority = filters.priority;
    }

    if (filters.search?.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { content: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (filters.status === 'active') {
      where.isActive = true;
      where.AND = [
        {
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
      ];
    } else if (filters.status === 'inactive') {
      where.isActive = false;
    } else if (filters.status === 'expired') {
      where.expiresAt = { lte: now };
    }

    return this.prisma.announcement.findMany({
      where,
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      include: {
        createdBy: {
          select: { id: true, fullName: true, employeeCode: true },
        },
        _count: { select: { reads: true } },
      },
    });
  }

  async findAllForEmployee(employeeId: string) {
    const now = new Date();
    const items = await this.prisma.announcement.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      include: {
        createdBy: {
          select: { id: true, fullName: true, employeeCode: true },
        },
        reads: {
          where: { employeeId },
          select: { readAt: true },
        },
      },
    });

    const formatted = items.map(({ reads, ...rest }) => ({
      ...rest,
      isRead: reads.length > 0,
      readAt: reads[0]?.readAt ?? null,
    }));

    const unreadCount = formatted.filter((item) => !item.isRead).length;

    return {
      unreadCount,
      items: formatted,
    };
  }

  async update(id: string, dto: UpdateAnnouncementDto, actorId: string) {
    const existing = await this.prisma.announcement.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Announcement not found');
    }

    const updated = await this.prisma.announcement.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.content !== undefined ? { content: dto.content.trim() } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.isPinned !== undefined ? { isPinned: dto.isPinned } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.expiresAt !== undefined
          ? { expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null }
          : {}),
      },
      include: {
        createdBy: {
          select: { id: true, fullName: true, employeeCode: true },
        },
        _count: { select: { reads: true } },
      },
    });

    await this.audit.log({
      actorId,
      action: 'UPDATE_ANNOUNCEMENT',
      entityType: 'Announcement',
      entityId: id,
      before: existing,
      after: updated,
    });

    return updated;
  }

  async remove(id: string, actorId: string) {
    const existing = await this.prisma.announcement.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Announcement not found');
    }

    await this.prisma.announcement.delete({ where: { id } });

    await this.audit.log({
      actorId,
      action: 'DELETE_ANNOUNCEMENT',
      entityType: 'Announcement',
      entityId: id,
      before: existing,
    });

    return { deleted: true, id };
  }

  async markRead(id: string, employeeId: string) {
    const existing = await this.prisma.announcement.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Announcement not found');
    }

    await this.prisma.announcementRead.upsert({
      where: {
        announcementId_employeeId: {
          announcementId: id,
          employeeId,
        },
      },
      create: {
        announcementId: id,
        employeeId,
      },
      update: {},
    });

    return { success: true };
  }

  async markAllRead(employeeId: string) {
    const now = new Date();
    const unread = await this.prisma.announcement.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        reads: { none: { employeeId } },
      },
      select: { id: true },
    });

    if (unread.length > 0) {
      await this.prisma.announcementRead.createMany({
        data: unread.map((item) => ({
          announcementId: item.id,
          employeeId,
        })),
        skipDuplicates: true,
      });
    }

    return { markedCount: unread.length };
  }
}
