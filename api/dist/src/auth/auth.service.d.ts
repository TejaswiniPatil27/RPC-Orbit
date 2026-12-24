import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { LoginDto, ChangePasswordDto } from './dto/login.dto';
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
        };
    }>;
    changePassword(userId: string, dto: ChangePasswordDto): Promise<{
        message: string;
    }>;
    registerFcmToken(userId: string, fcmToken: string): Promise<{
        registered: boolean;
    }>;
    getMe(userId: string): Promise<{
        id: string;
        employeeCode: string;
        fullName: string;
        loginEmail: string;
        role: import(".prisma/client").$Enums.UserRole;
        joiningDate: Date;
        employmentType: import(".prisma/client").$Enums.EmploymentType;
        employmentStatus: import(".prisma/client").$Enums.EmploymentStatus;
        mobileNumber: string | null;
        personalEmail: string | null;
        address: string | null;
        profilePhotoS3Key: string | null;
        shiftStartTime: string;
        shiftEndTime: string;
        graceMinutes: number;
        isFlexibleShift: boolean;
        isWfhDefault: boolean;
        department: {
            id: string;
            createdAt: Date;
            name: string;
            updatedAt: Date;
            description: string | null;
            isActive: boolean;
        } | null;
        designation: {
            id: string;
            createdAt: Date;
            name: string;
            updatedAt: Date;
            isActive: boolean;
        } | null;
        currentRoleEmails: {
            id: string;
            status: import(".prisma/client").$Enums.MailboxStatus;
            email: string;
        }[];
    } | null>;
}
