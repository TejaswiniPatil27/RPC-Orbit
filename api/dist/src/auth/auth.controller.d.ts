import { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto, SetPasswordDto, ChangePasswordDto, RegisterFcmTokenDto } from './dto/login.dto';
import { AuthUser } from '../common/decorators/current-user.decorator';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(dto: LoginDto, req: Request): Promise<{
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
    getMe(user: AuthUser): Promise<{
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
    setPassword(user: AuthUser, dto: SetPasswordDto): Promise<{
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
    changePassword(user: AuthUser, dto: ChangePasswordDto): Promise<{
        message: string;
    }>;
    registerFcmToken(user: AuthUser, dto: RegisterFcmTokenDto): Promise<{
        registered: boolean;
    }>;
    unregisterFcmToken(user: AuthUser, dto: RegisterFcmTokenDto): Promise<{
        removed: boolean;
    }>;
}
