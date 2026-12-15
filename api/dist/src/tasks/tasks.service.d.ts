import { TaskPriority, TaskStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
export declare class TasksService {
    private readonly prisma;
    private readonly notifications;
    private readonly logger;
    constructor(prisma: PrismaService, notifications: NotificationsService);
    private nextTaskNumber;
    create(dto: {
        title: string;
        description?: string;
        priority?: TaskPriority;
        dueDate?: string;
        assigneeId?: string;
        departmentId?: string;
    }, createdById: string): Promise<{
        department: {
            id: string;
            name: string;
        } | null;
        assignee: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        description: string | null;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        title: string;
        taskNumber: string;
        priority: import(".prisma/client").$Enums.TaskPriority;
        dueDate: Date | null;
        completionDate: Date | null;
        attachmentKeys: string[];
        assigneeId: string | null;
        createdById: string;
    }>;
    findAll(filters: {
        assigneeId?: string;
        departmentId?: string;
        status?: TaskStatus;
    }): Promise<({
        department: {
            id: string;
            name: string;
        } | null;
        assignee: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
        createdBy: {
            id: string;
            fullName: string;
        };
        comments: ({
            author: {
                id: string;
                fullName: string;
            };
        } & {
            id: string;
            createdAt: Date;
            content: string;
            taskId: string;
            authorId: string;
        })[];
    } & {
        id: string;
        description: string | null;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        title: string;
        taskNumber: string;
        priority: import(".prisma/client").$Enums.TaskPriority;
        dueDate: Date | null;
        completionDate: Date | null;
        attachmentKeys: string[];
        assigneeId: string | null;
        createdById: string;
    })[]>;
    updateStatus(id: string, status: TaskStatus): Promise<{
        id: string;
        description: string | null;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        title: string;
        taskNumber: string;
        priority: import(".prisma/client").$Enums.TaskPriority;
        dueDate: Date | null;
        completionDate: Date | null;
        attachmentKeys: string[];
        assigneeId: string | null;
        createdById: string;
    }>;
    addComment(taskId: string, authorId: string, content: string): Promise<{
        author: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        content: string;
        taskId: string;
        authorId: string;
    }>;
    checkOverdueTasks(): Promise<void>;
}
