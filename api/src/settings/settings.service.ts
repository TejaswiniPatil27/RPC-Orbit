import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  getDepartments() {
    return this.prisma.department.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  }

  createDepartment(name: string, description?: string) {
    return this.prisma.department.create({ data: { name, description } });
  }

  getDesignations() {
    return this.prisma.designation.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  }

  createDesignation(name: string) {
    return this.prisma.designation.create({ data: { name } });
  }

  getAnnouncements() {
    return this.prisma.announcement.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } });
  }

  createAnnouncement(title: string, content: string) {
    return this.prisma.announcement.create({ data: { title, content } });
  }
}
