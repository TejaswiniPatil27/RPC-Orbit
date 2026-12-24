import { MailboxStatus } from '@prisma/client';
import { RoleEmailsService } from './role-emails.service';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class RoleEmailsController {
    private readonly roleEmailsService;
    constructor(roleEmailsService: RoleEmailsService);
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
    reassign(id: string, body: {
        newEmployeeId: string | null;
        effectiveDate: string;
        reason: string;
        mailboxStatus?: MailboxStatus;
    }, user: AuthUser): Promise<{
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
