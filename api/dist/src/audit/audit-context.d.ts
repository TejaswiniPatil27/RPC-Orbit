import { AsyncLocalStorage } from 'async_hooks';
export interface AuditRequestContext {
    ipAddress?: string;
    platform?: string;
}
export declare const auditContextStorage: AsyncLocalStorage<AuditRequestContext>;
