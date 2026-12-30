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
exports.EmployeesService = void 0;
const common_1 = require("@nestjs/common");
const bcrypt = require("bcryptjs");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const audit_service_1 = require("../audit/audit.service");
let EmployeesService = class EmployeesService {
    prisma;
    audit;
    constructor(prisma, audit) {
        this.prisma = prisma;
        this.audit = audit;
    }
    async generateNextEmployeeCode() {
        const employees = await this.prisma.employee.findMany({
            select: { employeeCode: true },
            orderBy: { employeeCode: 'desc' },
            take: 1,
        });
        if (!employees.length)
            return 'EMP-001';
        const last = employees[0].employeeCode;
        const num = parseInt(last.replace('EMP-', ''), 10);
        const nextNum = Number.isNaN(num) ? 1 : num + 1;
        return `EMP-${String(nextNum).padStart(3, '0')}`;
    }
    async create(dto, actorId) {
        const email = dto.loginEmail.trim().toLowerCase();
        const exists = await this.prisma.employee.findUnique({ where: { loginEmail: email } });
        if (exists) {
            throw new common_1.ConflictException(`Login email ${email} is already assigned to another employee`);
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
    async findAll(filters) {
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
    async findOne(id) {
        const emp = await this.prisma.employee.findUnique({
            where: { id },
            include: {
                department: true,
                designation: true,
                reportingManager: { select: { id: true, employeeCode: true, fullName: true } },
                currentRoleEmails: true,
            },
        });
        if (!emp)
            throw new common_1.NotFoundException('Employee not found');
        const { passwordHash, ...safe } = emp;
        return safe;
    }
    async update(id, dto, actorId) {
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
    async processExit(id, dto, actorId) {
        const emp = await this.findOne(id);
        const shouldDisableNow = dto.employmentStatus === client_1.EmploymentStatus.RELIEVED ||
            dto.employmentStatus === client_1.EmploymentStatus.TERMINATED ||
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
                    individualEmailStatus: shouldDisableNow ? client_1.MailboxStatus.ARCHIVED : emp.individualEmailStatus,
                },
            });
            if (shouldDisableNow) {
                const heldRoleEmails = await tx.roleEmail.findMany({
                    where: { currentEmployeeId: id },
                });
                for (const re of heldRoleEmails) {
                    await tx.roleEmail.update({
                        where: { id: re.id },
                        data: { currentEmployeeId: null, status: client_1.MailboxStatus.REASSIGNED },
                    });
                    await tx.roleEmailAssignment.create({
                        data: {
                            roleEmailId: re.id,
                            employeeId: null,
                            previousEmployeeId: id,
                            effectiveDate: new Date(dto.exitDate),
                            reason: `Released on employee exit (${dto.employmentStatus}): ${dto.exitReason}`,
                            authorizedById: actorId,
                            mailboxStatus: client_1.MailboxStatus.REASSIGNED,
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
};
exports.EmployeesService = EmployeesService;
exports.EmployeesService = EmployeesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService])
], EmployeesService);
//# sourceMappingURL=employees.service.js.map