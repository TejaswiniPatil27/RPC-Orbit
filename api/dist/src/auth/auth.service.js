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
        const newHash = await bcrypt.hash(dto.newPassword, 10);
        await this.prisma.employee.update({
            where: { id: userId },
            data: { passwordHash: newHash },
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