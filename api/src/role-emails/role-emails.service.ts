import { Injectable, NotFoundException } from '@nestjs/common';
import { MailboxStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class RoleEmailsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll() {
    return this.prisma.roleEmail.findMany({
      include: {
        department: { select: { id: true, name: true } },
        currentEmployee: { select: { id: true, employeeCode: true, fullName: true } },
        assignments: {
          include: {
            employee: { select: { id: true, employeeCode: true, fullName: true } },
            authorizedBy: { select: { id: true, employeeCode: true, fullName: true } },
          },
          orderBy: { actionAt: 'desc' },
          take: 10,
        },
      },
      orderBy: { email: 'asc' },
    });
  }

  async reassign(
    roleEmailId: string,
    payload: {
      newEmployeeId: string | null;
      effectiveDate: string;
      reason: string;
      mailboxStatus?: MailboxStatus;
    },
    actorId: string,
  ) {
    const existing = await this.prisma.roleEmail.findUnique({ where: { id: roleEmailId } });
    if (!existing) throw new NotFoundException('Role email not found');

    const status = payload.mailboxStatus || (payload.newEmployeeId ? MailboxStatus.ACTIVE : MailboxStatus.REASSIGNED);

    const updated = await this.prisma.$transaction(async (tx) => {
      const re = await tx.roleEmail.update({
        where: { id: roleEmailId },
        data: {
          currentEmployeeId: payload.newEmployeeId,
          status,
        },
      });

      await tx.roleEmailAssignment.create({
        data: {
          roleEmailId,
          employeeId: payload.newEmployeeId,
          previousEmployeeId: existing.currentEmployeeId,
          effectiveDate: new Date(payload.effectiveDate),
          reason: payload.reason,
          authorizedById: actorId,
          mailboxStatus: status,
        },
      });

      return re;
    });

    await this.audit.log({
      actorId,
      action: 'REASSIGN_ROLE_EMAIL',
      entityType: 'RoleEmail',
      entityId: roleEmailId,
      before: { currentEmployeeId: existing.currentEmployeeId, status: existing.status },
      after: { currentEmployeeId: payload.newEmployeeId, status, reason: payload.reason },
    });

    return updated;
  }
}
