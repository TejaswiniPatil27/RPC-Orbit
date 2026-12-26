import { api } from './client';

export type QueryStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface DepartmentOption {
  id: string;
  name: string;
  description?: string | null;
}

export interface QueryItem {
  id: string;
  description: string;
  status: QueryStatus;
  departmentId: string;
  raisedById: string;
  resolvedById?: string | null;
  resolutionNote?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  department: {
    id: string;
    name: string;
  };
  raisedBy: {
    id: string;
    employeeCode: string;
    fullName: string;
    department?: { id: string; name: string } | null;
  };
  resolvedBy?: {
    id: string;
    employeeCode: string;
    fullName: string;
  } | null;
}

export async function fetchDepartments(): Promise<DepartmentOption[]> {
  const { data } = await api.get<DepartmentOption[]>('/settings/departments');
  return data;
}

export async function fetchQueries(params?: {
  status?: QueryStatus;
  departmentId?: string;
  search?: string;
  scope?: 'mine' | 'department' | 'all';
}): Promise<QueryItem[]> {
  const { data } = await api.get<QueryItem[]>('/queries', { params });
  return data;
}

export async function createQuery(payload: {
  departmentId: string;
  description: string;
}): Promise<QueryItem> {
  const { data } = await api.post<QueryItem>('/queries', payload);
  return data;
}

export async function resolveQuery(
  id: string,
  payload: { status?: QueryStatus; resolutionNote?: string },
): Promise<QueryItem> {
  const { data } = await api.patch<QueryItem>(`/queries/${id}/resolve`, payload);
  return data;
}
