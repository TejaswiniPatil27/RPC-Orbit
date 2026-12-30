import React, { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  AnnouncementItem,
  AnnouncementPriority,
  createAnnouncement,
  deleteAnnouncement,
  fetchAdminAnnouncements,
  updateAnnouncement,
} from '../api/announcements';
import { useAuth } from '../context/AuthContext';

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN_HR', 'MANAGEMENT'];

const PRIORITY_BADGE: Record<AnnouncementPriority, { label: string; cls: string }> = {
  NORMAL: {
    label: 'Normal',
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  IMPORTANT: {
    label: 'Important',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  URGENT: {
    label: 'Urgent',
    cls: 'bg-red-50 text-red-700 border-red-200',
  },
};

export const AnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const canManage = Boolean(user && ADMIN_ROLES.includes(user.role));

  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'expired'>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementItem | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('NORMAL');
  const [isPinned, setIsPinned] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [expiresAt, setExpiresAt] = useState('');
  const [sendPush, setSendPush] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminAnnouncements({
        status: statusFilter,
        priority: (priorityFilter || undefined) as AnnouncementPriority | undefined,
        search: search.trim() || undefined,
      });
      setItems(data);
    } catch (err) {
      console.error('Failed to load announcements', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, search]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const openCreateModal = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setPriority('NORMAL');
    setIsPinned(false);
    setIsActive(true);
    setExpiresAt('');
    setSendPush(true);
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEditModal = (item: AnnouncementItem) => {
    setEditing(item);
    setTitle(item.title);
    setContent(item.content);
    setPriority(item.priority);
    setIsPinned(item.isPinned);
    setIsActive(item.isActive);
    setExpiresAt(item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '');
    setSendPush(false);
    setErrorMsg('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setErrorMsg('Title and message are required.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const isoExpiry = expiresAt ? new Date(expiresAt).toISOString() : null;
      if (editing) {
        await updateAnnouncement(editing.id, {
          title: title.trim(),
          content: content.trim(),
          priority,
          isPinned,
          isActive,
          expiresAt: isoExpiry,
        });
      } else {
        await createAnnouncement({
          title: title.trim(),
          content: content.trim(),
          priority,
          isPinned,
          isActive,
          expiresAt: isoExpiry,
          sendPush,
        });
      }
      setModalOpen(false);
      await loadAnnouncements();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to save announcement.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: AnnouncementItem) => {
    try {
      await updateAnnouncement(item.id, { isActive: !item.isActive });
      await loadAnnouncements();
    } catch (err) {
      console.error('Failed to toggle active state', err);
    }
  };

  const handleTogglePin = async (item: AnnouncementItem) => {
    try {
      await updateAnnouncement(item.id, { isPinned: !item.isPinned });
      await loadAnnouncements();
    } catch (err) {
      console.error('Failed to toggle pin state', err);
    }
  };

  const handleDelete = async (item: AnnouncementItem) => {
    if (!window.confirm(`Delete announcement "${item.title}"? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteAnnouncement(item.id);
      await loadAnnouncements();
    } catch (err) {
      console.error('Failed to delete announcement', err);
    }
  };

  const isExpired = (item: AnnouncementItem) =>
    Boolean(item.expiresAt && new Date(item.expiresAt).getTime() <= Date.now());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-rpc-navy" />
            Announcements &amp; Notices
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Broadcast company-wide notices and updates to all employees on the mobile app.
          </p>
        </div>

        {canManage && (
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-rpc-navy text-white text-sm font-semibold rounded-lg hover:bg-blue-900 transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            New Announcement
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title or message..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rpc-navy/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="expired">Expired</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Priorities</option>
          <option value="NORMAL">Normal</option>
          <option value="IMPORTANT">Important</option>
          <option value="URGENT">Urgent</option>
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
          Loading announcements...
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white p-10 rounded-xl border border-slate-200 text-center">
          <Megaphone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-700">No announcements found</p>
          <p className="text-xs text-slate-500 mt-1">
            Create a broadcast notice to notify employees on the mobile app.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const badge = PRIORITY_BADGE[item.priority];
            const expired = isExpired(item);
            return (
              <div
                key={item.id}
                className={`bg-white p-5 rounded-xl border transition ${
                  item.isPinned ? 'border-blue-300 shadow-sm' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5 w-full min-w-0 sm:flex-1 sm:min-w-[260px]">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.isPinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          <Pin className="w-3 h-3" />
                          Pinned
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full border ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      {!item.isActive ? (
                        <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-slate-100 text-slate-600">
                          Inactive
                        </span>
                      ) : expired ? (
                        <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-orange-50 text-orange-700">
                          Expired
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700">
                          Live
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="text-sm text-slate-600 whitespace-pre-line">{item.content}</p>

                    <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-500">
                      <span>
                        Posted by{' '}
                        <strong className="text-slate-700">
                          {item.createdBy?.fullName || 'Admin'}
                        </strong>{' '}
                        on {new Date(item.createdAt).toLocaleString()}
                      </span>
                      {item.expiresAt && (
                        <span>
                          Expires: {new Date(item.expiresAt).toLocaleString()}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                        <Eye className="w-3.5 h-3.5" />
                        {item._count?.reads ?? 0} read
                      </span>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTogglePin(item)}
                        title={item.isPinned ? 'Unpin' : 'Pin to top'}
                        className={`p-2 rounded-lg border text-xs font-medium transition ${
                          item.isPinned
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleActive(item)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                      >
                        {item.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        onClick={() => openEditModal(item)}
                        title="Edit"
                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        title="Delete"
                        className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? 'Edit Announcement' : 'Broadcast New Announcement'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  placeholder="e.g., Office Closed on Friday"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rpc-navy/20"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Message / Notice *
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={5}
                  maxLength={5000}
                  placeholder="Write the full announcement details for employees..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rpc-navy/20"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="IMPORTANT">Important</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expires At (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Pin this announcement to the top
                </label>

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Active (visible to employees immediately)
                </label>

                {!editing && (
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendPush}
                      onChange={(e) => setSendPush(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Send push &amp; in-app notification to all active employees
                  </label>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold text-white bg-rpc-navy hover:bg-blue-900 rounded-lg disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : editing
                      ? 'Save Changes'
                      : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
