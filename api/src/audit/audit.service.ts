import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntryInput {
  actorId?: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntryInput) {
    return this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        before: entry.before ? (entry.before as any) : undefined,
        after: entry.after ? (entry.after as any) : undefined,
        ipAddress: entry.ipAddress,
      },
    });
  }

  async findAll(params: { entityType?: string; actorId?: string; limit?: number }) {
    return this.prisma.auditLog.findMany({
      where: {
        entityType: params.entityType || undefined,
        actorId: params.actorId || undefined,
      },
      include: {
        actor: {
          select: { id: true, employeeCode: true, fullName: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: params.limit ? Number(params.limit) : 100,
    });
  }
}
