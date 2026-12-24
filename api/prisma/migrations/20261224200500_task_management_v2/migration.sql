-- AlterEnum TaskPriority (migrate URGENT -> HIGH)
BEGIN;
CREATE TYPE "TaskPriority_new" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
ALTER TABLE "Task" ALTER COLUMN "priority" DROP DEFAULT;
ALTER TABLE "Task" ALTER COLUMN "priority" TYPE "TaskPriority_new" USING (
  CASE
    WHEN "priority"::text = 'URGENT' THEN 'HIGH'
    ELSE "priority"::text
  END::"TaskPriority_new"
);
ALTER TYPE "TaskPriority" RENAME TO "TaskPriority_old";
ALTER TYPE "TaskPriority_new" RENAME TO "TaskPriority";
DROP TYPE "TaskPriority_old";
ALTER TABLE "Task" ALTER COLUMN "priority" SET DEFAULT 'MEDIUM';
COMMIT;

-- AlterEnum TaskStatus (migrate PENDING -> NOT_STARTED, ON_HOLD -> CANCELLED)
BEGIN;
CREATE TYPE "TaskStatus_new" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');
ALTER TABLE "Task" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Task" ALTER COLUMN "status" TYPE "TaskStatus_new" USING (
  CASE
    WHEN "status"::text = 'PENDING' THEN 'NOT_STARTED'
    WHEN "status"::text = 'ON_HOLD' THEN 'CANCELLED'
    ELSE "status"::text
  END::"TaskStatus_new"
);
ALTER TYPE "TaskStatus" RENAME TO "TaskStatus_old";
ALTER TYPE "TaskStatus_new" RENAME TO "TaskStatus";
DROP TYPE "TaskStatus_old";
ALTER TABLE "Task" ALTER COLUMN "status" SET DEFAULT 'NOT_STARTED';
COMMIT;

-- AlterTable Task
ALTER TABLE "Task" ADD COLUMN "instructions" TEXT;

-- CreateTable TaskProgressHistory
CREATE TABLE "TaskProgressHistory" (
    "id" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "status" "TaskStatus" NOT NULL,
    "progressUpdate" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskProgressHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TaskProgressHistory_taskId_createdAt_idx" ON "TaskProgressHistory"("taskId", "createdAt");

-- AddForeignKey
ALTER TABLE "TaskProgressHistory" ADD CONSTRAINT "TaskProgressHistory_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskProgressHistory" ADD CONSTRAINT "TaskProgressHistory_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
