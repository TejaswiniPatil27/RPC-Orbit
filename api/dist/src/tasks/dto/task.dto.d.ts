import { TaskPriority, TaskStatus } from '@prisma/client';
export declare class CreateTaskDto {
    title: string;
    description?: string;
    priority?: TaskPriority;
    dueDate?: string;
    assigneeId?: string;
    departmentId?: string;
    instructions?: string;
}
export declare class UpdateTaskDto {
    title?: string;
    description?: string;
    priority?: TaskPriority;
    dueDate?: string | null;
    assigneeId?: string | null;
    departmentId?: string | null;
    instructions?: string | null;
}
export declare class UpdateTaskProgressDto {
    status: TaskStatus;
    progressUpdate?: string;
}
