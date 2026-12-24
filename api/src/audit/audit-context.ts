import { AsyncLocalStorage } from 'async_hooks';

export interface AuditRequestContext {
  ipAddress?: string;
  platform?: string;
}

export const auditContextStorage = new AsyncLocalStorage<AuditRequestContext>();
