import { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto, ChangePasswordDto, RegisterFcmTokenDto } from './dto/login.dto';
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
        };
    }>;
    getMe(user: AuthUser): Promise<{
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
    changePassword(user: AuthUser, dto: ChangePasswordDto): Promise<{
        message: string;
    }>;
    registerFcmToken(user: AuthUser, dto: RegisterFcmTokenDto): Promise<{
        registered: boolean;
    }>;
}
