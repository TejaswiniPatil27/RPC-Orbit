import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, QueryStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { CreateQueryDto, ResolveQueryDto } from './dto/query.dto';

const ADMIN_ROLES: UserRole[] = [
  UserRole.SUPER_ADMIN,
  UserRole.ADMIN_HR,
  UserRole.MANAGEMENT,
];

const QUERY_INCLUDE = {
  department: { select: { id: true, name: true } },
  raisedBy: {
    select: {
      id: true,
      employeeCode: true,
      fullName: true,
      department: { select: { id: true, name: true } },
    },
  },
  resolvedBy: {
    select: {
      id: true,
      employeeCode: true,
      fullName: true,
    },
  },
} satisfies Prisma.QueryInclude;

@Injectable()
export class QueriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private isAdmin(role: string): boolean {
    return ADMIN_ROLES.includes(role as UserRole);
  }

  async create(dto: CreateQueryDto, userId: string) {
    const department = await this.prisma.department.findFirst({
      where: { id: dto.departmentId, isActive: true },
    });
    if (!department) {
      throw new NotFoundException('Department not found or inactive');
    }

    const created = await this.prisma.query.create({
      data: {
        description: dto.description.trim(),
        departmentId: dto.departmentId,
        raisedById: userId,
        status: QueryStatus.OPEN,
      },
      include: QUERY_INCLUDE,
    });

    await this.audit.log({
      actorId: userId,
      action: 'CREATE_QUERY',
      entityType: 'Query',
      entityId: created.id,
      after: {
        departmentId: created.departmentId,
        status: created.status,
      },
    });

    return created;
  }

  async findAll(
    user: AuthUser,
    filters: {
      status?: QueryStatus;
      departmentId?: string;
      search?: string;
      scope?: 'mine' | 'department' | 'all';
    },
  ) {
    const admin = this.isAdmin(user.role);
    const andConditions: Prisma.QueryWhereInput[] = [];

    if (filters.status) {
      andConditions.push({ status: filters.status });
    }

    if (filters.search?.trim()) {
      const term = filters.search.trim();
      andConditions.push({
        OR: [
          { description: { contains: term, mode: 'insensitive' } },
          { resolutionNote: { contains: term, mode: 'insensitive' } },
          { raisedBy: { fullName: { contains: term, mode: 'insensitive' } } },
          { raisedBy: { employeeCode: { contains: term, mode: 'insensitive' } } },
        ],
      });
    }

    if (filters.scope === 'mine') {
      andConditions.push({ raisedById: user.id });
    } else if (filters.scope === 'department') {
      if (!user.departmentId) {
        return [];
      }
      andConditions.push({ departmentId: user.departmentId });
    } else if (!admin) {
      const visibilityOr: Prisma.QueryWhereInput[] = [{ raisedById: user.id }];
      if (user.departmentId) {
        visibilityOr.push({ departmentId: user.departmentId });
      }
      andConditions.push({ OR: visibilityOr });
    }

    if (admin && filters.departmentId) {
      andConditions.push({ departmentId: filters.departmentId });
    }

    const where: Prisma.QueryWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    return this.prisma.query.findMany({
      where,
      include: QUERY_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: AuthUser) {
    const query = await this.prisma.query.findUnique({
      where: { id },
      include: QUERY_INCLUDE,
    });

    if (!query) {
      throw new NotFoundException('Query not found');
    }

    const canView =
      this.isAdmin(user.role) ||
      query.raisedById === user.id ||
      (Boolean(user.departmentId) && query.departmentId === user.departmentId);

    if (!canView) {
      throw new ForbiddenException('You do not have access to this query');
    }

    return query;
  }

  async resolve(id: string, dto: ResolveQueryDto, user: AuthUser) {
    const existing = await this.prisma.query.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Query not found');
    }

    const canResolve =
      this.isAdmin(user.role) ||
      (Boolean(user.departmentId) && existing.departmentId === user.departmentId);

    if (!canResolve) {
      throw new ForbiddenException(
        'Only admins or employees of the target department can resolve this query',
      );
    }

    const nextStatus = dto.status ?? QueryStatus.RESOLVED;
    const isResolved = nextStatus === QueryStatus.RESOLVED;

    const updated = await this.prisma.query.update({
      where: { id },
      data: {
        status: nextStatus,
        resolutionNote:
          dto.resolutionNote !== undefined
            ? dto.resolutionNote.trim() || null
            : existing.resolutionNote,
        resolvedById: isResolved ? user.id : null,
        resolvedAt: isResolved ? new Date() : null,
      },
      include: QUERY_INCLUDE,
    });

    await this.audit.log({
      actorId: user.id,
      action: 'RESOLVE_QUERY',
      entityType: 'Query',
      entityId: id,
      before: {
        status: existing.status,
        resolutionNote: existing.resolutionNote,
      },
      after: {
        status: updated.status,
        resolutionNote: updated.resolutionNote,
        resolvedById: updated.resolvedById,
      },
    });

    return updated;
  }
}
