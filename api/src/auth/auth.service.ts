import { Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { LoginDto, ChangePasswordDto } from './dto/login.dto';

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

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.employee.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Current password is incorrect');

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
        department: true,
        designation: true,
        currentRoleEmails: { select: { id: true, email: true, status: true } },
      },
    });
  }
}
