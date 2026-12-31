import { PrismaClient, UserRole } from '@prisma/client';

const prisma = new PrismaClient();

const KEEP_ADMIN_CODE = process.env.KEEP_ADMIN_CODE || 'EMP-000';
const CONFIRMED = process.argv.includes('--confirm');

async function main() {
  if (!CONFIRMED) {
    console.error(
      'ABORTED: This script deletes all non-admin employees and all transactional/test records.',
    );
    console.error(
      `It keeps master config tables and the SUPER_ADMIN employee (${KEEP_ADMIN_CODE}).`,
    );
    console.error('\nTo proceed, run with --confirm:');
    console.error(
      '  DATABASE_URL="<PROD_URL>" npx ts-node prisma/reset-to-fresh.ts --confirm',
    );
    process.exit(1);
  }

  const admin =
    (await prisma.employee.findUnique({
      where: { employeeCode: KEEP_ADMIN_CODE },
    })) ||
    (await prisma.employee.findFirst({
      where: { role: UserRole.SUPER_ADMIN },
      orderBy: { createdAt: 'asc' },
    }));

  if (!admin) {
    throw new Error(
      `No SUPER_ADMIN employee found (looked for ${KEEP_ADMIN_CODE} and any SUPER_ADMIN). Aborting so you are not locked out.`,
    );
  }

  console.log(
    `Keeping SUPER_ADMIN: ${admin.employeeCode} — ${admin.fullName} (${admin.loginEmail})`,
  );

  await prisma.$transaction(async (tx) => {
    // 1. Attendance & Work Status
    const dailyWorkStatuses = await tx.dailyWorkStatus.deleteMany({});
    const attendanceRecords = await tx.attendanceRecord.deleteMany({});
    const correctionRequests = await tx.attendanceCorrectionRequest.deleteMany({});
    const wfhRequests = await tx.wfhRequest.deleteMany({});

    // 2. Leaves
    const leaveRequests = await tx.leaveRequest.deleteMany({});

    // 3. Tasks
    const taskComments = await tx.taskComment.deleteMany({});
    const taskProgress = await tx.taskProgressHistory.deleteMany({});
    const tasks = await tx.task.deleteMany({});

    // 4. Documents
    const docVersions = await tx.documentVersion.deleteMany({});
    const docs = await tx.document.deleteMany({});

    // 5. Announcements, Notifications, Queries, Audit Logs
    const announcementReads = await tx.announcementRead.deleteMany({});
    const announcements = await tx.announcement.deleteMany({});
    const notifications = await tx.notification.deleteMany({});
    const queries = await tx.query.deleteMany({});
    const auditLogs = await tx.auditLog.deleteMany({});

    // 6. Role Email assignments & unlink holders
    const roleAssignments = await tx.roleEmailAssignment.deleteMany({});
    await tx.roleEmail.updateMany({ data: { currentEmployeeId: null } });

    // 7. Clear reporting manager links & delete all other employees
    await tx.employee.updateMany({ data: { reportingManagerId: null } });
    const deletedEmployees = await tx.employee.deleteMany({
      where: { id: { not: admin.id } },
    });

    console.log('\nCleared records:');
    console.log(`  dailyWorkStatus:             ${dailyWorkStatuses.count}`);
    console.log(`  attendanceRecord:            ${attendanceRecords.count}`);
    console.log(`  attendanceCorrectionRequest: ${correctionRequests.count}`);
    console.log(`  wfhRequest:                  ${wfhRequests.count}`);
    console.log(`  leaveRequest:                ${leaveRequests.count}`);
    console.log(`  taskComment:                 ${taskComments.count}`);
    console.log(`  taskProgressHistory:         ${taskProgress.count}`);
    console.log(`  task:                        ${tasks.count}`);
    console.log(`  documentVersion:             ${docVersions.count}`);
    console.log(`  document:                    ${docs.count}`);
    console.log(`  announcementRead:            ${announcementReads.count}`);
    console.log(`  announcement:                ${announcements.count}`);
    console.log(`  notification:                ${notifications.count}`);
    console.log(`  query:                       ${queries.count}`);
    console.log(`  auditLog:                    ${auditLogs.count}`);
    console.log(`  roleEmailAssignment:         ${roleAssignments.count}`);
    console.log(`  employee (non-admin):        ${deletedEmployees.count}`);
  }, { maxWait: 15000, timeout: 120000 });

  console.log('\nDone! Master data (departments, designations, weekly offs, leave rules, geofences, holidays, unassigned role emails) was preserved.');
}

main()
  .catch((err) => {
    console.error('\nFAILED (transaction rolled back):', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
