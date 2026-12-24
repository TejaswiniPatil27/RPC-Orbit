import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class SettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  getDepartments() {
    return this.prisma.department.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  }

  async createDepartment(name: string, description?: string, actorId?: string) {
    const created = await this.prisma.department.create({ data: { name, description } });
    await this.audit.log({
      actorId,
      action: 'CREATE_DEPARTMENT',
      entityType: 'Department',
      entityId: created.id,
      after: created,
    });
    return created;
  }

  getDesignations() {
    return this.prisma.designation.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  }

  async createDesignation(name: string, actorId?: string) {
    const created = await this.prisma.designation.create({ data: { name } });
    await this.audit.log({
      actorId,
      action: 'CREATE_DESIGNATION',
      entityType: 'Designation',
      entityId: created.id,
      after: created,
    });
    return created;
  }

  getAnnouncements() {
    return this.prisma.announcement.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } });
  }

  async createAnnouncement(title: string, content: string, actorId?: string) {
    const created = await this.prisma.announcement.create({ data: { title, content } });
    await this.audit.log({
      actorId,
      action: 'CREATE_ANNOUNCEMENT',
      entityType: 'Announcement',
      entityId: created.id,
      after: created,
    });
    return created;
  }
}
