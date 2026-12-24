import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { auditContextStorage } from './audit-context';

export interface AuditEntryInput {
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string;
}

export interface FindAuditLogsParams {
  entityType?: string;
  action?: string;
  actorId?: string;
  platform?: string;
  search?: string;
  from?: string;
  to?: string;
  limit?: number;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  private resolveIpAddress(explicitIp?: string): string | undefined {
    const ctx = auditContextStorage.getStore();
    const ip = explicitIp || ctx?.ipAddress;
    const platform = ctx?.platform;
    if (platform && ip) return `[${platform}] ${ip}`;
    if (platform) return `[${platform}]`;
    return ip;
  }

  async log(entry: AuditEntryInput) {
    return this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        before: entry.before ? (entry.before as any) : undefined,
        after: entry.after ? (entry.after as any) : undefined,
        ipAddress: this.resolveIpAddress(entry.ipAddress),
      },
    });
  }

  async findAll(params: FindAuditLogsParams) {
    const where: Prisma.AuditLogWhereInput = {
      entityType: params.entityType || undefined,
      action: params.action ? { contains: params.action, mode: 'insensitive' } : undefined,
      actorId: params.actorId || undefined,
    };

    if (params.platform) {
      where.ipAddress = { startsWith: `[${params.platform.toLowerCase()}]` };
    }

    if (params.from || params.to) {
      where.createdAt = {
        gte: params.from ? new Date(`${params.from}T00:00:00.000Z`) : undefined,
        lte: params.to ? new Date(`${params.to}T23:59:59.999Z`) : undefined,
      };
    }

    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { action: { contains: q, mode: 'insensitive' } },
        { entityType: { contains: q, mode: 'insensitive' } },
        { entityId: { contains: q, mode: 'insensitive' } },
        { actor: { fullName: { contains: q, mode: 'insensitive' } } },
        { actor: { employeeCode: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const parsedLimit = params.limit ? Math.min(Math.max(Number(params.limit), 1), 500) : 200;

    return this.prisma.auditLog.findMany({
      where,
      include: {
        actor: {
          select: { id: true, employeeCode: true, fullName: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: Number.isFinite(parsedLimit) ? parsedLimit : 200,
    });
  }
}
