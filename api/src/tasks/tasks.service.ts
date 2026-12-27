import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { EmploymentStatus, Prisma, TaskPriority, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { CreateTaskDto, FilterTasksDto, UpdateTaskDto, UpdateTaskProgressDto } from './dto/task.dto';

const TASK_INCLUDE = {
  assignee: { select: { id: true, employeeCode: true, fullName: true } },
  department: { select: { id: true, name: true } },
  createdBy: { select: { id: true, employeeCode: true, fullName: true } },
};

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  private async nextTaskNumber(): Promise<string> {
    const last = await this.prisma.task.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { taskNumber: true },
    });
    const lastNum = last?.taskNumber ? parseInt(last.taskNumber.replace(/\D/g, ''), 10) || 0 : 0;
    const count = await this.prisma.task.count();
    const next = Math.max(lastNum, count) + 1;
    return `TSK-${String(next).padStart(4, '0')}`;
  }

  async getAssignees() {
    return this.prisma.employee.findMany({
      where: {
        employmentStatus: { in: [EmploymentStatus.ACTIVE, EmploymentStatus.ON_NOTICE] },
      },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, name: true } },
      },
      orderBy: { fullName: 'asc' },
    });
  }

  async create(dto: CreateTaskDto, createdById: string) {
    const taskNumber = await this.nextTaskNumber();
    const task = await this.prisma.task.create({
      data: {
        taskNumber,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        instructions: dto.instructions?.trim() || null,
        priority: dto.priority || TaskPriority.MEDIUM,
        status: TaskStatus.NOT_STARTED,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        assigneeId: dto.assigneeId || undefined,
        departmentId: dto.departmentId || undefined,
        createdById,
      },
      include: TASK_INCLUDE,
    });

    await this.audit.log({
      actorId: createdById,
      action: 'TASK_CREATED',
      entityType: 'Task',
      entityId: task.id,
      after: task,
    });

    if (dto.assigneeId && dto.assigneeId !== createdById) {
      const assignerName = task.createdBy?.fullName || 'Someone';
      await this.notifications.notifyUser({
        userId: dto.assigneeId,
        title: `New Task Assigned: ${task.taskNumber}`,
        body: `${assignerName} assigned you "${task.title}"`,
        type: 'TASK',
        entityId: task.id,
        data: { event: 'TASK_ASSIGNED' },
      });
    }

    return task;
  }

  private getTaskLocalDateString(dueDate: Date, tzOffsetMinutes: number): string {
    const iso = dueDate.toISOString();
    // Date-only values from web <input type="date"> are stored as T00:00:00.000Z
    if (iso.endsWith('T00:00:00.000Z')) {
      return iso.slice(0, 10);
    }
    return this.formatDateInOffset(dueDate, tzOffsetMinutes);
  }

  private addDaysToDateString(dateStr: string, days: number): string {
    const [y, m, d] = dateStr.split('-').map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d + days));
    return utc.toISOString().slice(0, 10);
  }

  private toFilterDateString(value: string, tzOffsetMinutes: number): string {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return value;
    }
    return this.formatDateInOffset(new Date(value), tzOffsetMinutes);
  }

  async findAll(filters: FilterTasksDto) {
    const tzOffset = filters.tzOffsetMinutes ?? new Date().getTimezoneOffset();
    const where: Prisma.TaskWhereInput = {
      departmentId: filters.departmentId || undefined,
      priority: filters.priority || undefined,
      createdById: filters.createdById || undefined,
    };

    if (filters.assigneeId === 'UNASSIGNED') {
      where.assigneeId = null;
    } else if (filters.assigneeId) {
      where.assigneeId = filters.assigneeId;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    let rangeFrom: string | undefined;
    let rangeTo: string | undefined;
    let overdueBefore: string | undefined;

    if (filters.dueDatePreset === 'NO_DUE_DATE') {
      where.dueDate = null;
    } else if (filters.dueDatePreset === 'TODAY') {
      const today = this.formatDateInOffset(new Date(), tzOffset);
      rangeFrom = today;
      rangeTo = today;
    } else if (filters.dueDatePreset === 'UPCOMING') {
      const today = this.formatDateInOffset(new Date(), tzOffset);
      rangeFrom = today;
      rangeTo = this.addDaysToDateString(today, 7);
    } else if (filters.dueDatePreset === 'OVERDUE') {
      overdueBefore = this.formatDateInOffset(new Date(), tzOffset);
      if (!filters.status) {
        where.status = { notIn: [TaskStatus.COMPLETED, TaskStatus.CANCELLED] };
      }
    } else if (filters.dueDateFrom || filters.dueDateTo) {
      if (filters.dueDateFrom) {
        rangeFrom = this.toFilterDateString(filters.dueDateFrom, tzOffset);
      }
      if (filters.dueDateTo) {
        rangeTo = this.toFilterDateString(filters.dueDateTo, tzOffset);
      }
    }

    if (overdueBefore) {
      where.dueDate = {
        lt: new Date(new Date(`${overdueBefore}T00:00:00.000Z`).getTime() + 18 * 3600_000),
      };
    } else if (rangeFrom || rangeTo) {
      where.dueDate = {
        gte: rangeFrom
          ? new Date(new Date(`${rangeFrom}T00:00:00.000Z`).getTime() - 18 * 3600_000)
          : undefined,
        lte: rangeTo
          ? new Date(new Date(`${rangeTo}T23:59:59.999Z`).getTime() + 18 * 3600_000)
          : undefined,
      };
    }

    const tasks = await this.prisma.task.findMany({
      where,
      include: TASK_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    if (overdueBefore) {
      return tasks.filter(
        (t) => t.dueDate && this.getTaskLocalDateString(t.dueDate, tzOffset) < overdueBefore!,
      );
    }

    if (rangeFrom || rangeTo) {
      return tasks.filter((t) => {
        if (!t.dueDate) return false;
        const localDate = this.getTaskLocalDateString(t.dueDate, tzOffset);
        if (rangeFrom && localDate < rangeFrom) return false;
        if (rangeTo && localDate > rangeTo) return false;
        return true;
      });
    }

    return tasks;
  }

  private formatDateInOffset(date: Date, tzOffsetMinutes: number): string {
    // getTimezoneOffset() returns (UTC - local) in minutes, so local = UTC - offset
    const localMs = date.getTime() - tzOffsetMinutes * 60_000;
    return new Date(localMs).toISOString().slice(0, 10);
  }

  async getSummary(params: {
    userId: string;
    scope: 'my' | 'all';
    date?: string;
    tzOffsetMinutes?: number;
  }) {
    const tzOffset = params.tzOffsetMinutes ?? new Date().getTimezoneOffset();
    const targetDate =
      params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
        ? params.date
        : this.formatDateInOffset(new Date(), tzOffset);

    const whereScope = params.scope === 'my' ? { assigneeId: params.userId } : {};

    const [groupedCounts, candidateDueTasks] = await Promise.all([
      this.prisma.task.groupBy({
        by: ['status'],
        where: whereScope,
        _count: { _all: true },
      }),
      this.prisma.task.findMany({
        where: {
          ...whereScope,
          dueDate: {
            gte: new Date(`${targetDate}T00:00:00.000Z`),
            // Widen query window by +/- 18h to cover all client timezones, then filter accurately in JS
            lte: new Date(new Date(`${targetDate}T23:59:59.999Z`).getTime() + 18 * 3600_000),
          },
        },
        include: TASK_INCLUDE,
        orderBy: [{ status: 'asc' }, { priority: 'asc' }, { createdAt: 'desc' }],
      }),
    ]);

    // Also include tasks up to 18h before targetDate UTC midnight for positive-UTC offsets
    const earlierCandidates = await this.prisma.task.findMany({
      where: {
        ...whereScope,
        dueDate: {
          gte: new Date(new Date(`${targetDate}T00:00:00.000Z`).getTime() - 18 * 3600_000),
          lt: new Date(`${targetDate}T00:00:00.000Z`),
        },
      },
      include: TASK_INCLUDE,
      orderBy: [{ status: 'asc' }, { priority: 'asc' }, { createdAt: 'desc' }],
    });

    const isDueOnTargetDate = (dueDate: Date | null): boolean => {
      if (!dueDate) return false;
      const iso = dueDate.toISOString();
      // Date-only values from web <input type="date"> are stored as T00:00:00.000Z
      if (iso.endsWith('T00:00:00.000Z') && iso.slice(0, 10) === targetDate) {
        return true;
      }
      return this.formatDateInOffset(dueDate, tzOffset) === targetDate;
    };

    const todayTasks = [...earlierCandidates, ...candidateDueTasks].filter((t) =>
      isDueOnTargetDate(t.dueDate),
    );

    const countMap: Record<TaskStatus, number> = {
      NOT_STARTED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const row of groupedCounts) {
      countMap[row.status] = row._count._all;
    }

    const activeTodayTasks = todayTasks.filter((t) => t.status !== TaskStatus.CANCELLED);
    const completedToday = activeTodayTasks.filter((t) => t.status === TaskStatus.COMPLETED).length;
    const totalToday = activeTodayTasks.length;
    const percentage = totalToday === 0 ? 0 : Math.round((completedToday / totalToday) * 100);

    return {
      date: targetDate,
      scope: params.scope,
      counts: {
        notStarted: countMap.NOT_STARTED,
        inProgress: countMap.IN_PROGRESS,
        completed: countMap.COMPLETED,
        cancelled: countMap.CANCELLED,
      },
      todayProgress: {
        total: totalToday,
        completed: completedToday,
        percentage,
      },
      todayTasks,
    };
  }

  async findOne(id: string) {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        ...TASK_INCLUDE,
        progressHistory: {
          include: {
            updatedBy: { select: { id: true, employeeCode: true, fullName: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        comments: {
          include: { author: { select: { id: true, fullName: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  async update(id: string, dto: UpdateTaskDto, userId: string) {
    const existing = await this.prisma.task.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Task not found');
    if (existing.createdById !== userId) {
      throw new ForbiddenException('Only the task creator can edit this task');
    }

    const updated = await this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title !== undefined ? dto.title.trim() : undefined,
        description: dto.description !== undefined ? dto.description?.trim() || null : undefined,
        instructions: dto.instructions !== undefined ? dto.instructions?.trim() || null : undefined,
        priority: dto.priority,
        dueDate: dto.dueDate !== undefined ? (dto.dueDate ? new Date(dto.dueDate) : null) : undefined,
        assigneeId: dto.assigneeId !== undefined ? dto.assigneeId || null : undefined,
        departmentId: dto.departmentId !== undefined ? dto.departmentId || null : undefined,
      },
      include: TASK_INCLUDE,
    });

    await this.audit.log({
      actorId: userId,
      action: 'TASK_UPDATED',
      entityType: 'Task',
      entityId: updated.id,
      before: existing,
      after: updated,
    });

    if (
      dto.assigneeId &&
      dto.assigneeId !== existing.assigneeId &&
      dto.assigneeId !== userId
    ) {
      const assignerName = updated.createdBy?.fullName || 'Someone';
      await this.notifications.notifyUser({
        userId: dto.assigneeId,
        title: `Task Assigned: ${updated.taskNumber}`,
        body: `${assignerName} assigned you "${updated.title}"`,
        type: 'TASK',
        entityId: updated.id,
        data: { event: 'TASK_ASSIGNED' },
      });
    }

    if (existing.createdById !== userId) {
      await this.notifications.notifyUser({
        userId: existing.createdById,
        title: `Task Updated: ${updated.taskNumber}`,
        body: `"${updated.title}" was updated.`,
        type: 'TASK',
        entityId: updated.id,
        data: { event: 'TASK_UPDATED' },
      });
    }

    return updated;
  }

  async updateProgress(id: string, dto: UpdateTaskProgressDto, userId: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });
    if (!task) throw new NotFoundException('Task not found');

    const [updatedTask] = await this.prisma.$transaction([
      this.prisma.task.update({
        where: { id },
        data: {
          status: dto.status,
          completionDate: dto.status === TaskStatus.COMPLETED ? new Date() : null,
        },
        include: TASK_INCLUDE,
      }),
      this.prisma.taskProgressHistory.create({
        data: {
          taskId: id,
          updatedById: userId,
          status: dto.status,
          progressUpdate: dto.progressUpdate?.trim() || null,
        },
      }),
    ]);

    const fullTask = await this.findOne(updatedTask.id);
    await this.audit.log({
      actorId: userId,
      action: 'TASK_PROGRESS_UPDATED',
      entityType: 'Task',
      entityId: updatedTask.id,
      before: {
        status: task.status,
        completionDate: task.completionDate,
      },
      after: {
        status: updatedTask.status,
        completionDate: updatedTask.completionDate,
        progressUpdate: dto.progressUpdate?.trim() || null,
      },
    });

    if (task.createdById !== userId) {
      const actor = await this.prisma.employee.findUnique({
        where: { id: userId },
        select: { fullName: true },
      });
      const actorName = actor?.fullName || 'An employee';
      const statusLabel = dto.status
        .toLowerCase()
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      const note = dto.progressUpdate?.trim();
      const snippet = note ? `: ${note.length > 80 ? `${note.slice(0, 77)}...` : note}` : '';
      await this.notifications.notifyUser({
        userId: task.createdById,
        title: `Task Updated: ${updatedTask.taskNumber}`,
        body: `${actorName} marked "${updatedTask.title}" as ${statusLabel}${snippet}`,
        type: 'TASK',
        entityId: updatedTask.id,
        data: { event: 'TASK_UPDATED' },
      });
    }

    return fullTask;
  }

  async getHistory(id: string) {
    const task = await this.prisma.task.findUnique({ where: { id }, select: { id: true } });
    if (!task) throw new NotFoundException('Task not found');

    return this.prisma.taskProgressHistory.findMany({
      where: { taskId: id },
      include: {
        updatedBy: { select: { id: true, employeeCode: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addComment(taskId: string, authorId: string, content: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
      select: { id: true, taskNumber: true, title: true, createdById: true, assigneeId: true },
    });
    if (!task) throw new NotFoundException('Task not found');

    const comment = await this.prisma.taskComment.create({
      data: { taskId, authorId, content },
      include: { author: { select: { id: true, fullName: true } } },
    });

    await this.audit.log({
      actorId: authorId,
      action: 'TASK_COMMENT_ADDED',
      entityType: 'TaskComment',
      entityId: comment.id,
      after: comment,
    });

    const authorName = comment.author?.fullName || 'Someone';
    const snippet = content.length > 80 ? `${content.slice(0, 77)}...` : content;
    const recipients = new Set<string>();
    if (task.createdById && task.createdById !== authorId) {
      recipients.add(task.createdById);
    }
    if (task.assigneeId && task.assigneeId !== authorId) {
      recipients.add(task.assigneeId);
    }
    for (const recipientId of recipients) {
      await this.notifications.notifyUser({
        userId: recipientId,
        title: `New Comment on ${task.taskNumber}`,
        body: `${authorName}: ${snippet}`,
        type: 'TASK',
        entityId: task.id,
        data: { event: 'TASK_COMMENTED' },
      });
    }

    return comment;
  }

  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async checkOverdueTasks() {
    const overdue = await this.prisma.task.findMany({
      where: {
        status: { in: [TaskStatus.NOT_STARTED, TaskStatus.IN_PROGRESS] },
        dueDate: { lt: new Date() },
        assigneeId: { not: null },
      },
    });

    for (const t of overdue) {
      if (t.assigneeId) {
        await this.notifications.notifyUser({
          userId: t.assigneeId,
          title: `Overdue Task: ${t.taskNumber}`,
          body: `"${t.title}" is past its due date.`,
          type: 'TASK',
          entityId: t.id,
          data: { event: 'TASK_OVERDUE' },
        });
      }
    }
    this.logger.log(`Checked overdue tasks: ${overdue.length} notified.`);
  }
}
