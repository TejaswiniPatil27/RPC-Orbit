"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const bcrypt = require("bcryptjs");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
let AuthService = class AuthService {
    prisma;
    jwtService;
    auditService;
    constructor(prisma, jwtService, auditService) {
        this.prisma = prisma;
        this.jwtService = jwtService;
        this.auditService = auditService;
    }
    async login(dto, ipAddress) {
        const identifier = dto.identifier.trim().toLowerCase();
        const user = await this.prisma.employee.findFirst({
            where: {
                OR: [
                    { loginEmail: identifier },
                    { employeeCode: dto.identifier.trim().toUpperCase() },
                ],
            },
            include: { department: true, designation: true },
        });
        if (!user) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (!user.isLoginEnabled || user.employmentStatus === 'RELIEVED' || user.employmentStatus === 'TERMINATED') {
            throw new common_1.ForbiddenException('Your login account has been disabled');
        }
        const valid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!valid) {
            throw new common_1.UnauthorizedException('Invalid credentials');
        }
        if (dto.fcmToken && !user.fcmTokens.includes(dto.fcmToken)) {
            await this.prisma.employee.update({
                where: { id: user.id },
                data: { fcmTokens: { push: dto.fcmToken }, lastActiveAt: new Date() },
            });
        }
        else {
            await this.prisma.employee.update({
                where: { id: user.id },
                data: { lastActiveAt: new Date() },
            });
        }
        const payload = {
            sub: user.id,
            employeeCode: user.employeeCode,
            loginEmail: user.loginEmail,
            fullName: user.fullName,
            role: user.role,
            departmentId: user.departmentId,
            mustChangePassword: user.mustChangePassword,
        };
        await this.auditService.log({
            actorId: user.id,
            action: 'LOGIN',
            entityType: 'Employee',
            entityId: user.id,
            ipAddress,
        });
        return {
            accessToken: this.jwtService.sign(payload),
            user: {
                id: user.id,
                employeeCode: user.employeeCode,
                fullName: user.fullName,
                loginEmail: user.loginEmail,
                role: user.role,
                department: user.department?.name,
                designation: user.designation?.name,
                shiftStartTime: user.shiftStartTime,
                shiftEndTime: user.shiftEndTime,
                isWfhDefault: user.isWfhDefault,
                mustChangePassword: user.mustChangePassword,
            },
        };
    }
    async setPassword(userId, dto) {
        const user = await this.prisma.employee.findUnique({
            where: { id: userId },
            include: { department: true, designation: true },
        });
        if (!user)
            throw new common_1.UnauthorizedException();
        if (!user.mustChangePassword) {
            throw new common_1.BadRequestException('Password is already set. Please use Change Password instead.');
        }
        if (dto.newPassword !== dto.confirmPassword) {
            throw new common_1.BadRequestException('New password and confirm password do not match');
        }
        const sameAsCurrent = await bcrypt.compare(dto.newPassword, user.passwordHash);
        if (sameAsCurrent) {
            throw new common_1.BadRequestException('New password must be different from your default password');
        }
        const newHash = await bcrypt.hash(dto.newPassword, 10);
        const updatedUser = await this.prisma.employee.update({
            where: { id: userId },
            data: {
                passwordHash: newHash,
                mustChangePassword: false,
                passwordChangedAt: new Date(),
            },
            include: { department: true, designation: true },
        });
        await this.auditService.log({
            actorId: userId,
            action: 'SET_PASSWORD',
            entityType: 'Employee',
            entityId: userId,
        });
        const payload = {
            sub: updatedUser.id,
            employeeCode: updatedUser.employeeCode,
            loginEmail: updatedUser.loginEmail,
            fullName: updatedUser.fullName,
            role: updatedUser.role,
            departmentId: updatedUser.departmentId,
            mustChangePassword: false,
        };
        return {
            message: 'Password set successfully',
            accessToken: this.jwtService.sign(payload),
            user: {
                id: updatedUser.id,
                employeeCode: updatedUser.employeeCode,
                fullName: updatedUser.fullName,
                loginEmail: updatedUser.loginEmail,
                role: updatedUser.role,
                department: updatedUser.department?.name,
                designation: updatedUser.designation?.name,
                shiftStartTime: updatedUser.shiftStartTime,
                shiftEndTime: updatedUser.shiftEndTime,
                isWfhDefault: updatedUser.isWfhDefault,
                mustChangePassword: false,
            },
        };
    }
    async changePassword(userId, dto) {
        const user = await this.prisma.employee.findUnique({ where: { id: userId } });
        if (!user)
            throw new common_1.UnauthorizedException();
        const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
        if (!valid)
            throw new common_1.UnauthorizedException('Current password is incorrect');
        if (dto.confirmPassword !== undefined && dto.newPassword !== dto.confirmPassword) {
            throw new common_1.BadRequestException('New password and confirm password do not match');
        }
        if (dto.newPassword === dto.currentPassword) {
            throw new common_1.BadRequestException('New password must be different from your current password');
        }
        const newHash = await bcrypt.hash(dto.newPassword, 10);
        await this.prisma.employee.update({
            where: { id: userId },
            data: {
                passwordHash: newHash,
                mustChangePassword: false,
                passwordChangedAt: new Date(),
            },
        });
        await this.auditService.log({
            actorId: userId,
            action: 'CHANGE_PASSWORD',
            entityType: 'Employee',
            entityId: userId,
        });
        return { message: 'Password updated successfully' };
    }
    async registerFcmToken(userId, fcmToken) {
        const user = await this.prisma.employee.findUnique({
            where: { id: userId },
            select: { fcmTokens: true },
        });
        if (user && !user.fcmTokens.includes(fcmToken)) {
            await this.prisma.employee.update({
                where: { id: userId },
                data: { fcmTokens: { push: fcmToken } },
            });
        }
        return { registered: true };
    }
    async unregisterFcmToken(userId, fcmToken) {
        const user = await this.prisma.employee.findUnique({
            where: { id: userId },
            select: { fcmTokens: true },
        });
        if (user && user.fcmTokens.includes(fcmToken)) {
            await this.prisma.employee.update({
                where: { id: userId },
                data: { fcmTokens: user.fcmTokens.filter((t) => t !== fcmToken) },
            });
        }
        return { removed: true };
    }
    async getMe(userId) {
        return this.prisma.employee.findUnique({
            where: { id: userId },
            select: {
                id: true,
                employeeCode: true,
                fullName: true,
                loginEmail: true,
                role: true,
                employmentType: true,
                employmentStatus: true,
                joiningDate: true,
                mobileNumber: true,
                personalEmail: true,
                address: true,
                profilePhotoS3Key: true,
                shiftStartTime: true,
                shiftEndTime: true,
                graceMinutes: true,
                isFlexibleShift: true,
                isWfhDefault: true,
                mustChangePassword: true,
                passwordChangedAt: true,
                department: true,
                designation: true,
                currentRoleEmails: { select: { id: true, email: true, status: true } },
            },
        });
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        jwt_1.JwtService,
        audit_service_1.AuditService])
], AuthService);
//# sourceMappingURL=auth.service.js.map