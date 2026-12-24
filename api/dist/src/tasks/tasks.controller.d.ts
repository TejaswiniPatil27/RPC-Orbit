import { TaskStatus } from '@prisma/client';
import { TasksService } from './tasks.service';
import { CreateTaskDto, FilterTasksDto, UpdateTaskDto, UpdateTaskProgressDto } from './dto/task.dto';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class TasksController {
    private readonly tasksService;
    constructor(tasksService: TasksService);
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
    create(dto: CreateTaskDto, user: AuthUser): Promise<{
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
    findMine(user: AuthUser, filters: FilterTasksDto): Promise<({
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
    getSummary(user: AuthUser, scope?: 'my' | 'all', date?: string, tzOffsetMinutes?: string): Promise<{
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
    update(id: string, dto: UpdateTaskDto, user: AuthUser): Promise<{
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
    updateProgress(id: string, dto: UpdateTaskProgressDto, user: AuthUser): Promise<{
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
    updateStatus(id: string, status: TaskStatus, user: AuthUser): Promise<{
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
    addComment(id: string, content: string, user: AuthUser): Promise<{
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
}
