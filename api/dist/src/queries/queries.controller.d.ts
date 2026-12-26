import { QueryStatus } from '@prisma/client';
import { AuthUser } from '../common/decorators/current-user.decorator';
import { CreateQueryDto, ResolveQueryDto } from './dto/query.dto';
import { QueriesService } from './queries.service';
export declare class QueriesController {
    private readonly queriesService;
    constructor(queriesService: QueriesService);
    create(dto: CreateQueryDto, user: AuthUser): Promise<{
        department: {
            id: string;
            name: string;
        };
        raisedBy: {
            id: string;
            department: {
                id: string;
                name: string;
            } | null;
            employeeCode: string;
            fullName: string;
        };
        resolvedBy: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string;
        status: import(".prisma/client").$Enums.QueryStatus;
        resolutionNote: string | null;
        resolvedAt: Date | null;
        raisedById: string;
        resolvedById: string | null;
    }>;
    findAll(user: AuthUser, status?: QueryStatus, departmentId?: string, search?: string, scope?: 'mine' | 'department' | 'all'): Promise<({
        department: {
            id: string;
            name: string;
        };
        raisedBy: {
            id: string;
            department: {
                id: string;
                name: string;
            } | null;
            employeeCode: string;
            fullName: string;
        };
        resolvedBy: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string;
        status: import(".prisma/client").$Enums.QueryStatus;
        resolutionNote: string | null;
        resolvedAt: Date | null;
        raisedById: string;
        resolvedById: string | null;
    })[]>;
    findOne(id: string, user: AuthUser): Promise<{
        department: {
            id: string;
            name: string;
        };
        raisedBy: {
            id: string;
            department: {
                id: string;
                name: string;
            } | null;
            employeeCode: string;
            fullName: string;
        };
        resolvedBy: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string;
        status: import(".prisma/client").$Enums.QueryStatus;
        resolutionNote: string | null;
        resolvedAt: Date | null;
        raisedById: string;
        resolvedById: string | null;
    }>;
    resolve(id: string, dto: ResolveQueryDto, user: AuthUser): Promise<{
        department: {
            id: string;
            name: string;
        };
        raisedBy: {
            id: string;
            department: {
                id: string;
                name: string;
            } | null;
            employeeCode: string;
            fullName: string;
        };
        resolvedBy: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
    } & {
        id: string;
        description: string;
        createdAt: Date;
        updatedAt: Date;
        departmentId: string;
        status: import(".prisma/client").$Enums.QueryStatus;
        resolutionNote: string | null;
        resolvedAt: Date | null;
        raisedById: string;
        resolvedById: string | null;
    }>;
}
