import { QueryStatus } from '@prisma/client';
export declare class CreateQueryDto {
    departmentId: string;
    description: string;
}
export declare class ResolveQueryDto {
    status?: QueryStatus;
    resolutionNote?: string;
}
