import { MailboxStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
export declare class RoleEmailsService {
    private readonly prisma;
    private readonly audit;
    constructor(prisma: PrismaService, audit: AuditService);
    findAll(): Promise<({
        department: {
            id: string;
            name: string;
        } | null;
        currentEmployee: {
            id: string;
            employeeCode: string;
            fullName: string;
        } | null;
        assignments: ({
            employee: {
                id: string;
                employeeCode: string;
                fullName: string;
            } | null;
            authorizedBy: {
                id: string;
                employeeCode: string;
                fullName: string;
            };
        } & {
            id: string;
            employeeId: string | null;
            reason: string | null;
            actionAt: Date;
            roleEmailId: string;
            previousEmployeeId: string | null;
            effectiveDate: Date;
            authorizedById: string;
            mailboxStatus: import(".prisma/client").$Enums.MailboxStatus;
        })[];
    } & {
        id: string;
        createdAt: Date;
        departmentId: string | null;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.MailboxStatus;
        email: string;
        purpose: string | null;
        currentEmployeeId: string | null;
    })[]>;
    reassign(roleEmailId: string, payload: {
        newEmployeeId: string | null;
        effectiveDate: string;
        reason: string;
        mailboxStatus?: MailboxStatus;
    }, actorId: string): Promise<{
        id: string;
        createdAt: Date;
        departmentId: string | null;
        updatedAt: Date;
        status: import(".prisma/client").$Enums.MailboxStatus;
        email: string;
        purpose: string | null;
        currentEmployeeId: string | null;
    }>;
}
