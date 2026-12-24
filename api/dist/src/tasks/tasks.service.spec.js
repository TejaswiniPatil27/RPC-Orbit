"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const tasks_service_1 = require("./tasks.service");
describe('TasksService — Audit Logging', () => {
    const makeService = () => {
        const mockPrisma = {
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
                }),
                findUnique: jest.fn().mockResolvedValue({
                    id: 'task-1',
                    taskNumber: 'TSK-0001',
                    title: 'Test Task',
                    status: client_1.TaskStatus.NOT_STARTED,
                    completionDate: null,
                    createdById: 'user-1',
                    assigneeId: null,
                }),
                update: jest.fn().mockResolvedValue({
                    id: 'task-1',
                    taskNumber: 'TSK-0001',
                    title: 'Updated Task',
                    status: client_1.TaskStatus.IN_PROGRESS,
                    completionDate: null,
                    createdById: 'user-1',
                }),
            },
            taskProgressHistory: {
                create: jest.fn().mockResolvedValue({ id: 'hist-1' }),
            },
            taskComment: {
                create: jest.fn().mockResolvedValue({
                    id: 'comment-1',
                    taskId: 'task-1',
                    authorId: 'user-1',
                    content: 'Looks good',
                }),
            },
            $transaction: jest.fn((ops) => Promise.all(ops)),
        };
        const mockNotifications = { notifyUser: jest.fn() };
        const mockAudit = { log: jest.fn() };
        const service = new tasks_service_1.TasksService(mockPrisma, mockNotifications, mockAudit);
        return { service, mockAudit };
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
    it('logs TASK_COMMENT_ADDED on addComment', async () => {
        const { service, mockAudit } = makeService();
        await service.addComment('task-1', 'user-1', 'Looks good');
        expect(mockAudit.log).toHaveBeenCalledWith(expect.objectContaining({
            actorId: 'user-1',
            action: 'TASK_COMMENT_ADDED',
            entityType: 'TaskComment',
            entityId: 'comment-1',
        }));
    });
});
//# sourceMappingURL=tasks.service.spec.js.map