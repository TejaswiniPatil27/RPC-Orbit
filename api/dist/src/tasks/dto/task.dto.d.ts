import { TaskPriority, TaskStatus } from '@prisma/client';
export declare const DUE_DATE_PRESETS: readonly ["TODAY", "OVERDUE", "UPCOMING", "NO_DUE_DATE"];
export type DueDatePreset = (typeof DUE_DATE_PRESETS)[number];
export declare class FilterTasksDto {
    priority?: TaskPriority;
    status?: TaskStatus;
    assigneeId?: string;
    createdById?: string;
    departmentId?: string;
    dueDatePreset?: DueDatePreset;
    dueDateFrom?: string;
    dueDateTo?: string;
    tzOffsetMinutes?: number;
}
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
