import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { CreateTaskDto, FilterTasksDto, UpdateTaskDto, UpdateTaskProgressDto } from './dto/task.dto';
export declare class TasksService {
    private readonly prisma;
    private readonly notifications;
    private readonly audit;
    private readonly logger;
    constructor(prisma: PrismaService, notifications: NotificationsService, audit: AuditService);
    private nextTaskNumber;
    getAssignees(): Promise<{
        id: string;
        department: {
            id: string;
            name: string;
        } | null;
        designation: {
            id: string;
            name: string;
        } | null;
        employeeCode: string;
        fullName: string;
    }[]>;
    create(dto: CreateTaskDto, createdById: string): Promise<{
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
            employeeCode: string;
            fullName: string;
        };
    } & {
        id: string;
        description: string | null;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        title: string;
        priority: import(".prisma/client").$Enums.TaskPriority;
        assigneeId: string | null;
        createdById: string;
        dueDate: Date | null;
        instructions: string | null;
        taskNumber: string;
        completionDate: Date | null;
        attachmentKeys: string[];
    }>;
    private getTaskLocalDateString;
    private addDaysToDateString;
    private toFilterDateString;
    findAll(filters: FilterTasksDto): Promise<({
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
            employeeCode: string;
            fullName: string;
        };
    } & {
        id: string;
        description: string | null;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        title: string;
        priority: import(".prisma/client").$Enums.TaskPriority;
        assigneeId: string | null;
        createdById: string;
        dueDate: Date | null;
        instructions: string | null;
        taskNumber: string;
        completionDate: Date | null;
        attachmentKeys: string[];
    })[]>;
    private formatDateInOffset;
    getSummary(params: {
        userId: string;
        scope: 'my' | 'all';
        date?: string;
        tzOffsetMinutes?: number;
    }): Promise<{
        date: string;
        scope: "my" | "all";
        counts: {
            notStarted: number;
            inProgress: number;
            completed: number;
            cancelled: number;
        };
        todayProgress: {
            total: number;
            completed: number;
            percentage: number;
        };
        todayTasks: ({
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
                employeeCode: string;
                fullName: string;
            };
        } & {
            id: string;
            description: string | null;
            createdAt: Date;
            updatedAt: Date;
            departmentId: string | null;
            status: import(".prisma/client").$Enums.TaskStatus;
            title: string;
            priority: import(".prisma/client").$Enums.TaskPriority;
            assigneeId: string | null;
            createdById: string;
            dueDate: Date | null;
            instructions: string | null;
            taskNumber: string;
            completionDate: Date | null;
            attachmentKeys: string[];
        })[];
    }>;
    findOne(id: string): Promise<{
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
            employeeCode: string;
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
            taskId: string;
            content: string;
            authorId: string;
        })[];
        progressHistory: ({
            updatedBy: {
                id: string;
                employeeCode: string;
                fullName: string;
            };
        } & {
            id: string;
            createdAt: Date;
            status: import(".prisma/client").$Enums.TaskStatus;
            progressUpdate: string | null;
            taskId: string;
            updatedById: string;
        })[];
    } & {
        id: string;
        description: string | null;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        title: string;
        priority: import(".prisma/client").$Enums.TaskPriority;
        assigneeId: string | null;
        createdById: string;
        dueDate: Date | null;
        instructions: string | null;
        taskNumber: string;
        completionDate: Date | null;
        attachmentKeys: string[];
    }>;
    update(id: string, dto: UpdateTaskDto, userId: string): Promise<{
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
            employeeCode: string;
            fullName: string;
        };
    } & {
        id: string;
        description: string | null;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        title: string;
        priority: import(".prisma/client").$Enums.TaskPriority;
        assigneeId: string | null;
        createdById: string;
        dueDate: Date | null;
        instructions: string | null;
        taskNumber: string;
        completionDate: Date | null;
        attachmentKeys: string[];
    }>;
    updateProgress(id: string, dto: UpdateTaskProgressDto, userId: string): Promise<{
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
            employeeCode: string;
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
            taskId: string;
            content: string;
            authorId: string;
        })[];
        progressHistory: ({
            updatedBy: {
                id: string;
                employeeCode: string;
                fullName: string;
            };
        } & {
            id: string;
            createdAt: Date;
            status: import(".prisma/client").$Enums.TaskStatus;
            progressUpdate: string | null;
            taskId: string;
            updatedById: string;
        })[];
    } & {
        id: string;
        description: string | null;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string | null;
        status: import(".prisma/client").$Enums.TaskStatus;
        title: string;
        priority: import(".prisma/client").$Enums.TaskPriority;
        assigneeId: string | null;
        createdById: string;
        dueDate: Date | null;
        instructions: string | null;
        taskNumber: string;
        completionDate: Date | null;
        attachmentKeys: string[];
    }>;
    getHistory(id: string): Promise<({
        updatedBy: {
            id: string;
            employeeCode: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        status: import(".prisma/client").$Enums.TaskStatus;
        progressUpdate: string | null;
        taskId: string;
        updatedById: string;
    })[]>;
    addComment(taskId: string, authorId: string, content: string): Promise<{
        author: {
            id: string;
            fullName: string;
        };
    } & {
        id: string;
        createdAt: Date;
        taskId: string;
        content: string;
        authorId: string;
    }>;
    checkOverdueTasks(): Promise<void>;
}
