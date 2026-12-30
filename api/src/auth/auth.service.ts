import { BadRequestException, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { LoginDto, SetPasswordDto, ChangePasswordDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
  ) {}

  async login(dto: LoginDto, ipAddress?: string) {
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
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isLoginEnabled || user.employmentStatus === 'RELIEVED' || user.employmentStatus === 'TERMINATED') {
      throw new ForbiddenException('Your login account has been disabled');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (dto.fcmToken && !user.fcmTokens.includes(dto.fcmToken)) {
      await this.prisma.employee.update({
        where: { id: user.id },
        data: { fcmTokens: { push: dto.fcmToken }, lastActiveAt: new Date() },
      });
    } else {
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

  async setPassword(userId: string, dto: SetPasswordDto) {
    const user = await this.prisma.employee.findUnique({
      where: { id: userId },
      include: { department: true, designation: true },
    });
    if (!user) throw new UnauthorizedException();

    if (!user.mustChangePassword) {
      throw new BadRequestException('Password is already set. Please use Change Password instead.');
    }

    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('New password and confirm password do not match');
    }

    const sameAsCurrent = await bcrypt.compare(dto.newPassword, user.passwordHash);
    if (sameAsCurrent) {
      throw new BadRequestException('New password must be different from your default password');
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

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.employee.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Current password is incorrect');

    if (dto.confirmPassword !== undefined && dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('New password and confirm password do not match');
    }

    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException('New password must be different from your current password');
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

  async registerFcmToken(userId: string, fcmToken: string) {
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

  async unregisterFcmToken(userId: string, fcmToken: string) {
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

  async getMe(userId: string) {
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
}
