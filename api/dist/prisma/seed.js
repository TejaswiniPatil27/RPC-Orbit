"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Seeding RPC Orbit database...');
    const departmentNames = [
        'Legal',
        'Accounts & Audit',
        'Compliance',
        'Management',
        'Election',
        'Administration',
        'Redevelopment',
    ];
    const deptMap = {};
    for (const name of departmentNames) {
        const dept = await prisma.department.upsert({
            where: { name },
            update: {},
            create: { name, description: `${name} Department` },
        });
        deptMap[name] = dept.id;
    }
    const designationNames = [
        'Chief Executive Officer (CEO)',
        'Chief Legal Officer (CLO)',
        'Chief Management Executive',
        'Liaison Officer',
        'Chief Administrative & Management Officer',
        'Accounts Executive',
        'Jr. Accountant',
        'Society Manager',
        'Compliance Manager',
        'Area Compliance Manager',
        'Audit Executive',
    ];
    const desigMap = {};
    for (const name of designationNames) {
        const desig = await prisma.designation.upsert({
            where: { name },
            update: {},
            create: { name },
        });
        desigMap[name] = desig.id;
    }
    const days = [
        { dayOfWeek: 0, label: 'Sunday', isWeeklyOff: true },
        { dayOfWeek: 1, label: 'Monday', isWeeklyOff: false },
        { dayOfWeek: 2, label: 'Tuesday', isWeeklyOff: false },
        { dayOfWeek: 3, label: 'Wednesday', isWeeklyOff: false },
        { dayOfWeek: 4, label: 'Thursday', isWeeklyOff: false },
        { dayOfWeek: 5, label: 'Friday', isWeeklyOff: false },
        { dayOfWeek: 6, label: 'Saturday', isWeeklyOff: false },
    ];
    for (const d of days) {
        await prisma.weeklyOffConfig.upsert({
            where: { dayOfWeek: d.dayOfWeek },
            update: {},
            create: d,
        });
    }
    const existingLeaveRule = await prisma.leaveRuleConfig.findFirst();
    if (!existingLeaveRule) {
        await prisma.leaveRuleConfig.create({
            data: {
                annualPaidLeaveQuota: 10,
                quotaWindowStartMonth: 1,
                quotaWindowEndMonth: 10,
                sickLeaveMedCertMinDays: 2,
                enableSandwichLeaveFlag: true,
                halfDayHours: 3,
            },
        });
    }
    await prisma.geofenceLocation.upsert({
        where: { name: 'RPC Head Office' },
        update: {},
        create: {
            name: 'RPC Head Office',
            address: 'R P Consultants & Services Head Office, Mumbai',
            latitude: 19.0760,
            longitude: 72.8777,
            radiusMeters: 200,
            isOffice: true,
            isActive: true,
        },
    });
    const holidays = [
        { date: '2026-01-26', name: 'Republic Day' },
        { date: '2026-02-19', name: 'Chhatrapati Shivaji Maharaj Jayanti' },
        { date: '2026-03-04', name: 'Holi' },
        { date: '2026-03-19', name: 'Gudi Padwa' },
        { date: '2026-05-01', name: 'Maharashtra Day' },
        { date: '2026-08-15', name: 'Independence Day' },
        { date: '2026-08-28', name: 'Raksha Bandhan' },
        { date: '2026-09-14', name: 'Ganesh Chaturthi' },
        { date: '2026-09-25', name: 'Anant Chaturthi' },
        { date: '2026-10-11', name: 'Ghatasthapana' },
        { date: '2026-10-20', name: 'Dasara' },
        { date: '2026-11-08', name: 'Diwali' },
        { date: '2026-12-25', name: 'Christmas Day' },
    ];
    for (const h of holidays) {
        const dt = new Date(`${h.date}T00:00:00.000Z`);
        await prisma.holiday.upsert({
            where: { date_name: { date: dt, name: h.name } },
            update: {},
            create: {
                name: h.name,
                date: dt,
                year: dt.getUTCFullYear(),
            },
        });
    }
    const defaultPasswordHash = await bcrypt.hash('RpcOrbit@2026', 10);
    const employeesSeed = [
        {
            employeeCode: 'EMP-000',
            fullName: 'Rahul Patil',
            loginEmail: 'rahul.patil@rpc.com',
            role: client_1.UserRole.SUPER_ADMIN,
            department: 'Management',
            designation: 'Chief Executive Officer (CEO)',
            shiftStartTime: '10:00',
            shiftEndTime: '18:30',
            isFlexibleShift: true,
            isWfhDefault: false,
        },
        {
            employeeCode: 'EMP-001',
            fullName: 'Gayatri Chawla',
            loginEmail: 'gayatri.chawla@rpc.com',
            role: client_1.UserRole.LEGAL,
            department: 'Legal',
            designation: 'Chief Legal Officer (CLO)',
            shiftStartTime: '10:00',
            shiftEndTime: '18:30',
            isFlexibleShift: true,
            isWfhDefault: true,
        },
        {
            employeeCode: 'EMP-002',
            fullName: 'Aparna Shinde',
            loginEmail: 'aparna.shinde@rpc.com',
            role: client_1.UserRole.MANAGEMENT,
            department: 'Management',
            designation: 'Chief Management Executive',
            shiftStartTime: '10:00',
            shiftEndTime: '18:30',
            isFlexibleShift: true,
            isWfhDefault: false,
        },
        {
            employeeCode: 'EMP-003',
            fullName: 'Sanjay Patil',
            loginEmail: 'sanjay.patil@rpc.com',
            role: client_1.UserRole.EMPLOYEE,
            department: 'Administration',
            designation: 'Liaison Officer',
            shiftStartTime: '10:30',
            shiftEndTime: '18:30',
            isFlexibleShift: false,
            isWfhDefault: false,
        },
        {
            employeeCode: 'EMP-004',
            fullName: 'Surekha Kotagi',
            loginEmail: 'surekha.kotagi@rpc.com',
            role: client_1.UserRole.ADMIN_HR,
            department: 'Administration',
            designation: 'Chief Administrative & Management Officer',
            shiftStartTime: '10:30',
            shiftEndTime: '18:30',
            isFlexibleShift: false,
            isWfhDefault: false,
        },
        {
            employeeCode: 'EMP-005',
            fullName: 'Rakhi Shivgan',
            loginEmail: 'rakhi.shivgan@rpc.com',
            role: client_1.UserRole.ACCOUNTS,
            department: 'Accounts & Audit',
            designation: 'Accounts Executive',
            shiftStartTime: '10:00',
            shiftEndTime: '18:30',
            isFlexibleShift: false,
            isWfhDefault: false,
        },
        {
            employeeCode: 'EMP-008',
            fullName: 'Madan Kargutkar',
            loginEmail: 'madan.kargutkar@rpc.com',
            role: client_1.UserRole.COMPLIANCE,
            department: 'Compliance',
            designation: 'Compliance Manager',
            shiftStartTime: '10:00',
            shiftEndTime: '18:30',
            isFlexibleShift: false,
            isWfhDefault: false,
        },
    ];
    const empMap = {};
    for (const e of employeesSeed) {
        const emp = await prisma.employee.upsert({
            where: { employeeCode: e.employeeCode },
            update: {},
            create: {
                employeeCode: e.employeeCode,
                fullName: e.fullName,
                loginEmail: e.loginEmail,
                passwordHash: defaultPasswordHash,
                mustChangePassword: true,
                role: e.role,
                departmentId: deptMap[e.department],
                designationId: desigMap[e.designation],
                joiningDate: new Date('2024-11-25T00:00:00.000Z'),
                shiftStartTime: e.shiftStartTime,
                shiftEndTime: e.shiftEndTime,
                isFlexibleShift: e.isFlexibleShift,
                isWfhDefault: e.isWfhDefault,
            },
        });
        empMap[e.employeeCode] = emp.id;
    }
    const roleEmails = [
        { email: 'legal@rpc.com', dept: 'Legal', purpose: 'Reusable role-based mailbox/alias', holder: 'EMP-001' },
        { email: 'accounts@rpc.com', dept: 'Accounts & Audit', purpose: 'Reusable role-based mailbox/alias', holder: 'EMP-005' },
        { email: 'compliance@rpc.com', dept: 'Compliance', purpose: 'Reusable role-based mailbox/alias', holder: 'EMP-008' },
        { email: 'admin@rpc.com', dept: 'Administration', purpose: 'Reusable role-based mailbox/alias', holder: 'EMP-004' },
        { email: 'management@rpc.com', dept: 'Management', purpose: 'Reusable role-based mailbox/alias', holder: 'EMP-002' },
        { email: 'election@rpc.com', dept: 'Election', purpose: 'Reusable role-based mailbox/alias', holder: null },
        { email: 'redevelopment@rpc.com', dept: 'Redevelopment', purpose: 'Reusable role-based mailbox/alias', holder: null },
        { email: 'societymanager@rpc.com', dept: 'Management', purpose: 'Reusable role-based mailbox/alias', holder: null },
    ];
    for (const re of roleEmails) {
        const holderId = re.holder ? empMap[re.holder] : null;
        const roleEmail = await prisma.roleEmail.upsert({
            where: { email: re.email },
            update: {},
            create: {
                email: re.email,
                purpose: re.purpose,
                departmentId: deptMap[re.dept],
                currentEmployeeId: holderId,
                status: client_1.MailboxStatus.ACTIVE,
            },
        });
        if (holderId) {
            const existingAssign = await prisma.roleEmailAssignment.findFirst({
                where: { roleEmailId: roleEmail.id },
            });
            if (!existingAssign) {
                await prisma.roleEmailAssignment.create({
                    data: {
                        roleEmailId: roleEmail.id,
                        employeeId: holderId,
                        effectiveDate: new Date('2024-11-25T00:00:00.000Z'),
                        reason: 'Initial role email allocation',
                        authorizedById: empMap['EMP-000'],
                        mailboxStatus: client_1.MailboxStatus.ACTIVE,
                    },
                });
            }
        }
    }
    console.log('Seed completed! Default password for seeded users: RpcOrbit@2026');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map