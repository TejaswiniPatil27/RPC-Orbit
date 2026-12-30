import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { LoginDto, SetPasswordDto, ChangePasswordDto } from './dto/login.dto';
export declare class AuthService {
    private readonly prisma;
    private readonly jwtService;
    private readonly auditService;
    constructor(prisma: PrismaService, jwtService: JwtService, auditService: AuditService);
    login(dto: LoginDto, ipAddress?: string): Promise<{
        accessToken: string;
        user: {
            id: string;
            employeeCode: string;
            fullName: string;
            loginEmail: string;
            role: import(".prisma/client").$Enums.UserRole;
            department: string | undefined;
            designation: string | undefined;
            shiftStartTime: string;
            shiftEndTime: string;
            isWfhDefault: boolean;
            mustChangePassword: boolean;
        };
    }>;
    setPassword(userId: string, dto: SetPasswordDto): Promise<{
        message: string;
        accessToken: string;
        user: {
            id: string;
            employeeCode: string;
            fullName: string;
            loginEmail: string;
            role: import(".prisma/client").$Enums.UserRole;
            department: string | undefined;
            designation: string | undefined;
            shiftStartTime: string;
            shiftEndTime: string;
            isWfhDefault: boolean;
            mustChangePassword: boolean;
        };
    }>;
    changePassword(userId: string, dto: ChangePasswordDto): Promise<{
        message: string;
    }>;
    registerFcmToken(userId: string, fcmToken: string): Promise<{
        registered: boolean;
    }>;
    unregisterFcmToken(userId: string, fcmToken: string): Promise<{
        removed: boolean;
    }>;
    getMe(userId: string): Promise<{
        id: string;
        department: {
            id: string;
            name: string;
            description: string | null;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        } | null;
        designation: {
            id: string;
            name: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        } | null;
        address: string | null;
        employeeCode: string;
        loginEmail: string;
        fullName: string;
        mustChangePassword: boolean;
        passwordChangedAt: Date | null;
        role: import(".prisma/client").$Enums.UserRole;
        joiningDate: Date;
        employmentType: import(".prisma/client").$Enums.EmploymentType;
        employmentStatus: import(".prisma/client").$Enums.EmploymentStatus;
        mobileNumber: string | null;
        personalEmail: string | null;
        profilePhotoS3Key: string | null;
        shiftStartTime: string;
        shiftEndTime: string;
        graceMinutes: number;
        isFlexibleShift: boolean;
        isWfhDefault: boolean;
        currentRoleEmails: {
            id: string;
            email: string;
            status: import(".prisma/client").$Enums.MailboxStatus;
        }[];
    } | null>;
}
