import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { EmploymentStatus, MailboxStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateEmployeeDto, UpdateEmployeeDto, ExitEmployeeDto } from './dto/employee.dto';

@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async generateNextEmployeeCode(): Promise<string> {
    const employees = await this.prisma.employee.findMany({
      select: { employeeCode: true },
      orderBy: { employeeCode: 'desc' },
      take: 1,
    });
    if (!employees.length) return 'EMP-001';
    const last = employees[0].employeeCode;
    const num = parseInt(last.replace('EMP-', ''), 10);
    const nextNum = Number.isNaN(num) ? 1 : num + 1;
    return `EMP-${String(nextNum).padStart(3, '0')}`;
  }

  async create(dto: CreateEmployeeDto, actorId: string) {
    const email = dto.loginEmail.trim().toLowerCase();
    const exists = await this.prisma.employee.findUnique({ where: { loginEmail: email } });
    if (exists) {
      throw new ConflictException(`Login email ${email} is already assigned to another employee`);
    }

    const employeeCode = await this.generateNextEmployeeCode();
    const passwordHash = await bcrypt.hash(dto.password || 'RpcOrbit@2026', 10);

    const employee = await this.prisma.employee.create({
      data: {
        employeeCode,
        fullName: dto.fullName,
        loginEmail: email,
        passwordHash,
        mustChangePassword: true,
        role: dto.role,
        departmentId: dto.departmentId,
        designationId: dto.designationId,
        joiningDate: new Date(dto.joiningDate),
        employmentType: dto.employmentType,
        mobileNumber: dto.mobileNumber,
        personalEmail: dto.personalEmail,
        reportingManagerId: dto.reportingManagerId,
        address: dto.address,
        shiftStartTime: dto.shiftStartTime || '10:00',
        shiftEndTime: dto.shiftEndTime || '18:30',
        graceMinutes: dto.graceMinutes ?? 15,
        isFlexibleShift: dto.isFlexibleShift ?? false,
        isWfhDefault: dto.isWfhDefault ?? false,
        customWeeklyOffDays: dto.customWeeklyOffDays || [],
        remarks: dto.remarks,
      },
      include: { department: true, designation: true },
    });

    await this.audit.log({
      actorId,
      action: 'CREATE',
      entityType: 'Employee',
      entityId: employee.id,
      after: { employeeCode: employee.employeeCode, fullName: employee.fullName, loginEmail: employee.loginEmail },
    });

    return employee;
  }

  async findAll(filters: {
    search?: string;
    departmentId?: string;
    status?: EmploymentStatus;
  }) {
    return this.prisma.employee.findMany({
      where: {
        departmentId: filters.departmentId || undefined,
        employmentStatus: filters.status || undefined,
        OR: filters.search
          ? [
              { fullName: { contains: filters.search, mode: 'insensitive' } },
              { employeeCode: { contains: filters.search, mode: 'insensitive' } },
              { loginEmail: { contains: filters.search, mode: 'insensitive' } },
            ]
          : undefined,
      },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        loginEmail: true,
        role: true,
        employmentType: true,
        employmentStatus: true,
        joiningDate: true,
        exitDate: true,
        mobileNumber: true,
        shiftStartTime: true,
        shiftEndTime: true,
        isFlexibleShift: true,
        isWfhDefault: true,
        isLoginEnabled: true,
        individualEmailStatus: true,
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, name: true } },
        currentRoleEmails: { select: { id: true, email: true, status: true } },
      },
      orderBy: { employeeCode: 'asc' },
    });
  }

  async findOne(id: string) {
    const emp = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        department: true,
        designation: true,
        reportingManager: { select: { id: true, employeeCode: true, fullName: true } },
        currentRoleEmails: true,
      },
    });
    if (!emp) throw new NotFoundException('Employee not found');
    const { passwordHash, ...safe } = emp;
    return safe;
  }

  async update(id: string, dto: UpdateEmployeeDto, actorId: string) {
    const before = await this.findOne(id);
    const updated = await this.prisma.employee.update({
      where: { id },
      data: dto,
      include: { department: true, designation: true },
    });

    await this.audit.log({
      actorId,
      action: 'UPDATE',
      entityType: 'Employee',
      entityId: id,
      before,
      after: dto,
    });

    const { passwordHash, ...safe } = updated;
    return safe;
  }

  /**
   * Employee Exit / Resignation Lifecycle:
   * - Retains all historical attendance, leave, tasks, documents.
   * - Disables software login and archives individual login email.
   * - Releases any assigned role-based official email for reassignment.
   */
  async processExit(id: string, dto: ExitEmployeeDto, actorId: string) {
    const emp = await this.findOne(id);
    const shouldDisableNow =
      dto.employmentStatus === EmploymentStatus.RELIEVED ||
      dto.employmentStatus === EmploymentStatus.TERMINATED ||
      new Date(dto.exitDate) <= new Date();

    const updated = await this.prisma.$transaction(async (tx) => {
      const updatedEmp = await tx.employee.update({
        where: { id },
        data: {
          employmentStatus: dto.employmentStatus,
          exitDate: new Date(dto.exitDate),
          noticePeriodDays: dto.noticePeriodDays,
          exitReason: dto.exitReason,
          isLoginEnabled: shouldDisableNow ? false : emp.isLoginEnabled,
          individualEmailStatus: shouldDisableNow ? MailboxStatus.ARCHIVED : emp.individualEmailStatus,
        },
      });

      if (shouldDisableNow) {
        const heldRoleEmails = await tx.roleEmail.findMany({
          where: { currentEmployeeId: id },
        });
        for (const re of heldRoleEmails) {
          await tx.roleEmail.update({
            where: { id: re.id },
            data: { currentEmployeeId: null, status: MailboxStatus.REASSIGNED },
          });
          await tx.roleEmailAssignment.create({
            data: {
              roleEmailId: re.id,
              employeeId: null,
              previousEmployeeId: id,
              effectiveDate: new Date(dto.exitDate),
              reason: `Released on employee exit (${dto.employmentStatus}): ${dto.exitReason}`,
              authorizedById: actorId,
              mailboxStatus: MailboxStatus.REASSIGNED,
            },
          });
        }
      }

      return updatedEmp;
    });

    await this.audit.log({
      actorId,
      action: 'EXIT_PROCESS',
      entityType: 'Employee',
      entityId: id,
      before: { employmentStatus: emp.employmentStatus, isLoginEnabled: emp.isLoginEnabled },
      after: { employmentStatus: updated.employmentStatus, exitDate: updated.exitDate, isLoginEnabled: updated.isLoginEnabled },
    });

    const { passwordHash, ...safe } = updated;
    return safe;
  }
}
