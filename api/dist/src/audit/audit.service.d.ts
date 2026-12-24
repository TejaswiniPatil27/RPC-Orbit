import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
export interface AuditEntryInput {
    actorId?: string;
    action: string;
    entityType: string;
    entityId: string;
    before?: unknown;
    after?: unknown;
    ipAddress?: string;
}
export interface FindAuditLogsParams {
    entityType?: string;
    action?: string;
    actorId?: string;
    platform?: string;
    search?: string;
    from?: string;
    to?: string;
    limit?: number;
}
export declare class AuditService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    private resolveIpAddress;
    log(entry: AuditEntryInput): Promise<{
        id: string;
        createdAt: Date;
        action: string;
        entityType: string;
        entityId: string;
        before: Prisma.JsonValue | null;
        after: Prisma.JsonValue | null;
        ipAddress: string | null;
        actorId: string | null;
    }>;
    findAll(params: FindAuditLogsParams): Promise<({
        actor: {
            id: string;
            employeeCode: string;
            fullName: string;
            role: import(".prisma/client").$Enums.UserRole;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        action: string;
        entityType: string;
        entityId: string;
        before: Prisma.JsonValue | null;
        after: Prisma.JsonValue | null;
        ipAddress: string | null;
        actorId: string | null;
    })[]>;
}
