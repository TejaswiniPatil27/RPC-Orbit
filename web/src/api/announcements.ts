import { api } from './client';

export type AnnouncementPriority = 'NORMAL' | 'IMPORTANT' | 'URGENT';

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  isPinned: boolean;
  isActive: boolean;
  expiresAt?: string | null;
  createdById?: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    id: string;
    fullName: string;
    employeeCode: string;
  } | null;
  _count?: {
    reads: number;
  };
}

export async function fetchAdminAnnouncements(params?: {
  status?: 'active' | 'inactive' | 'expired' | 'all';
  priority?: AnnouncementPriority;
  search?: string;
}): Promise<AnnouncementItem[]> {
  const { data } = await api.get<AnnouncementItem[]>('/announcements/admin', { params });
  return data;
}

export async function createAnnouncement(payload: {
  title: string;
  content: string;
  priority: AnnouncementPriority;
  isPinned: boolean;
  isActive: boolean;
  expiresAt?: string | null;
  sendPush: boolean;
}): Promise<AnnouncementItem> {
  const { data } = await api.post<AnnouncementItem>('/announcements', payload);
  return data;
}

export async function updateAnnouncement(
  id: string,
  payload: Partial<{
    title: string;
    content: string;
    priority: AnnouncementPriority;
    isPinned: boolean;
    isActive: boolean;
    expiresAt: string | null;
  }>,
): Promise<AnnouncementItem> {
  const { data } = await api.patch<AnnouncementItem>(`/announcements/${id}`, payload);
  return data;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await api.delete(`/announcements/${id}`);
}
