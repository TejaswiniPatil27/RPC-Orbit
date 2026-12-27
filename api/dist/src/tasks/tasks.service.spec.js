"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const tasks_service_1 = require("./tasks.service");
describe('TasksService — Audit Logging & Notifications', () => {
    const makeService = () => {
        const mockPrisma = {
            employee: {
                findUnique: jest.fn().mockResolvedValue({ id: 'user-2', fullName: 'Bob Smith' }),
            },
            task: {
                findFirst: jest.fn().mockResolvedValue(null),
                count: jest.fn().mockResolvedValue(0),
                create: jest.fn().mockResolvedValue({
                    id: 'task-1',
                    taskNumber: 'TSK-0001',
                    title: 'Test Task',
                    status: client_1.TaskStatus.NOT_STARTED,
                    priority: client_1.TaskPriority.MEDIUM,
                    createdById: 'user-1',
                    createdBy: { id: 'user-1', employeeCode: 'EMP001', fullName: 'Alice Jones' },
                }),
                findUnique: jest.fn().mockResolvedValue({
                    id: 'task-1',
                    taskNumber: 'TSK-0001',
                    title: 'Test Task',
                    status: client_1.TaskStatus.NOT_STARTED,
                    completionDate: null,
                    createdById: 'user-1',
                    assigneeId: 'user-2',
                }),
                update: jest.fn().mockResolvedValue({
                    id: 'task-1',
                    taskNumber: 'TSK-0001',
                    title: 'Updated Task',
                    status: client_1.TaskStatus.IN_PROGRESS,
                    completionDate: null,
                    createdById: 'user-1',
                    createdBy: { id: 'user-1', employeeCode: 'EMP001', fullName: 'Alice Jones' },
                }),
            },
            taskProgressHistory: {
                create: jest.fn().mockResolvedValue({ id: 'hist-1' }),
            },
            taskComment: {
                create: jest.fn().mockResolvedValue({
                    id: 'comment-1',
                    taskId: 'task-1',
                    authorId: 'user-2',
                    content: 'Looks good',
                    author: { id: 'user-2', fullName: 'Bob Smith' },
                }),
            },
            $transaction: jest.fn((ops) => Promise.all(ops)),
        };
        const mockNotifications = { notifyUser: jest.fn() };
        const mockAudit = { log: jest.fn() };
        const service = new tasks_service_1.TasksService(mockPrisma, mockNotifications, mockAudit);
        return { service, mockAudit, mockNotifications, mockPrisma };
    };
    it('logs TASK_CREATED on create', async () => {
        const { service, mockAudit } = makeService();
        await service.create({ title: 'Test Task' }, 'user-1');
        expect(mockAudit.log).toHaveBeenCalledWith(expect.objectContaining({
            actorId: 'user-1',
            action: 'TASK_CREATED',
            entityType: 'Task',
            entityId: 'task-1',
        }));
    });
    it('notifies assignee when task is assigned to another employee', async () => {
        const { service, mockNotifications } = makeService();
        await service.create({ title: 'Test Task', assigneeId: 'user-2' }, 'user-1');
        expect(mockNotifications.notifyUser).toHaveBeenCalledWith(expect.objectContaining({
            userId: 'user-2',
            type: 'TASK',
            entityId: 'task-1',
            data: { event: 'TASK_ASSIGNED' },
        }));
    });
    it('does not notify when task is assigned to the creator', async () => {
        const { service, mockNotifications } = makeService();
        await service.create({ title: 'Test Task', assigneeId: 'user-1' }, 'user-1');
        expect(mockNotifications.notifyUser).not.toHaveBeenCalled();
    });
    it('logs TASK_UPDATED on update', async () => {
        const { service, mockAudit } = makeService();
        await service.update('task-1', { title: 'Updated Task' }, 'user-1');
        expect(mockAudit.log).toHaveBeenCalledWith(expect.objectContaining({
            actorId: 'user-1',
            action: 'TASK_UPDATED',
            entityType: 'Task',
            entityId: 'task-1',
        }));
    });
    it('logs TASK_PROGRESS_UPDATED on updateProgress', async () => {
        const { service, mockAudit } = makeService();
        await service.updateProgress('task-1', { status: client_1.TaskStatus.IN_PROGRESS, progressUpdate: 'Started' }, 'user-1');
        expect(mockAudit.log).toHaveBeenCalledWith(expect.objectContaining({
            actorId: 'user-1',
            action: 'TASK_PROGRESS_UPDATED',
            entityType: 'Task',
            entityId: 'task-1',
        }));
    });
    it('notifies task creator when another employee updates task progress', async () => {
        const { service, mockNotifications } = makeService();
        await service.updateProgress('task-1', { status: client_1.TaskStatus.IN_PROGRESS, progressUpdate: 'Started working' }, 'user-2');
        expect(mockNotifications.notifyUser).toHaveBeenCalledWith(expect.objectContaining({
            userId: 'user-1',
            type: 'TASK',
            entityId: 'task-1',
            data: { event: 'TASK_UPDATED' },
        }));
    });
    it('does not notify task creator when creator updates their own task progress', async () => {
        const { service, mockNotifications } = makeService();
        await service.updateProgress('task-1', { status: client_1.TaskStatus.IN_PROGRESS, progressUpdate: 'Started' }, 'user-1');
        expect(mockNotifications.notifyUser).not.toHaveBeenCalled();
    });
    it('logs TASK_COMMENT_ADDED and notifies task creator on addComment', async () => {
        const { service, mockAudit, mockNotifications } = makeService();
        await service.addComment('task-1', 'user-2', 'Looks good');
        expect(mockAudit.log).toHaveBeenCalledWith(expect.objectContaining({
            actorId: 'user-2',
            action: 'TASK_COMMENT_ADDED',
            entityType: 'TaskComment',
            entityId: 'comment-1',
        }));
        expect(mockNotifications.notifyUser).toHaveBeenCalledWith(expect.objectContaining({
            userId: 'user-1',
            type: 'TASK',
            entityId: 'task-1',
            data: { event: 'TASK_COMMENTED' },
        }));
    });
});
//# sourceMappingURL=tasks.service.spec.js.map