import { TaskPriority, TaskStatus } from '@prisma/client';
import { TasksService } from './tasks.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class TasksController {
    private readonly tasksService;
    constructor(tasksService: TasksService);
    create(body: {
        title: string;
        description?: string;
        priority?: TaskPriority;
        dueDate?: string;
        assigneeId?: string;
        departmentId?: string;
    }, user: AuthUser): Promise<{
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
    findAll(assigneeId?: string, departmentId?: string, status?: TaskStatus): Promise<({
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
    findMine(user: AuthUser): Promise<({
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
    addComment(id: string, content: string, user: AuthUser): Promise<{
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
}
