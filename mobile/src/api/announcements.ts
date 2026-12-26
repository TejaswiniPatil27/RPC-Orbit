import { api } from './client';

export type AnnouncementPriority = 'NORMAL' | 'IMPORTANT' | 'URGENT';

export interface EmployeeAnnouncement {
  id: string;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  isPinned: boolean;
  isActive: boolean;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
  isRead: boolean;
  readAt?: string | null;
  createdBy?: {
    id: string;
    fullName: string;
    employeeCode: string;
  } | null;
}

export interface AnnouncementsResponse {
  unreadCount: number;
  items: EmployeeAnnouncement[];
}

export async function fetchAnnouncements(): Promise<AnnouncementsResponse> {
  const { data } = await api.get<AnnouncementsResponse>('/announcements');
  return data;
}

export async function markAnnouncementRead(id: string): Promise<void> {
  await api.post(`/announcements/${id}/read`);
}

export async function markAllAnnouncementsRead(): Promise<void> {
  await api.post('/announcements/read-all');
}
