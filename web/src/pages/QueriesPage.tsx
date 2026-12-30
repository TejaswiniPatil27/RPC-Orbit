import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Search,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

type QueryStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

interface DepartmentOption {
  id: string;
  name: string;
}

interface QueryItem {
  id: string;
  description: string;
  status: QueryStatus;
  departmentId: string;
  raisedById: string;
  resolvedById?: string | null;
  resolutionNote?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  department: { id: string; name: string };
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

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN_HR', 'MANAGEMENT'];

const STATUS_BADGE: Record<QueryStatus, { label: string; cls: string }> = {
  OPEN: {
    label: 'Open',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    cls: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  RESOLVED: {
    label: 'Resolved',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export const QueriesPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = Boolean(user && ADMIN_ROLES.includes(user.role));

  const [queries, setQueries] = useState<QueryItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  const [resolvingItem, setResolvingItem] = useState<QueryItem | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDepartments = useCallback(async () => {
    try {
      const { data } = await api.get<DepartmentOption[]>('/settings/departments');
      setDepartments(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const loadQueries = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      if (departmentFilter) params.departmentId = departmentFilter;
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get<QueryItem[]>('/queries', { params });
      setQueries(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, departmentFilter, search]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    loadQueries();
  }, [loadQueries]);

  const canResolve = (item: QueryItem) => {
    if (!user) return false;
    if (isAdmin) return true;
    return Boolean(user.department && user.department === item.department.name);
  };

  const handleStatusUpdate = async (
    item: QueryItem,
    status: QueryStatus,
    note?: string,
  ) => {
    setSubmitting(true);
    try {
      await api.patch(`/queries/${item.id}/resolve`, {
        status,
        resolutionNote: note,
      });
      setResolvingItem(null);
      setResolutionNote('');
      await loadQueries();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const openCount = queries.filter((q) => q.status === 'OPEN').length;
  const inProgressCount = queries.filter((q) => q.status === 'IN_PROGRESS').length;
  const resolvedCount = queries.filter((q) => q.status === 'RESOLVED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Employee Queries</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review and resolve queries raised by employees across departments.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Open Queries</p>
            <p className="text-xl font-bold text-slate-900">{openCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">In Progress</p>
            <p className="text-xl font-bold text-slate-900">{inProgressCount}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Resolved</p>
            <p className="text-xl font-bold text-slate-900">{resolvedCount}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by employee or query text..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rpc-navy/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rpc-navy/20"
        >
          <option value="">All Statuses</option>
          <option value="OPEN">Open</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="RESOLVED">Resolved</option>
        </select>

        {isAdmin && (
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rpc-navy/20"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading queries...
          </div>
        ) : queries.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No queries found matching the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Raised By</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Query</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Resolution</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {queries.map((q) => {
                  const badge = STATUS_BADGE[q.status] || STATUS_BADGE.OPEN;
                  const allowed = canResolve(q);
                  return (
                    <tr key={q.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                        {new Date(q.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {q.raisedBy.fullName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {q.raisedBy.employeeCode}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700">
                          {q.department.name}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-md text-slate-700 whitespace-pre-wrap">
                        {q.description}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 max-w-xs text-xs text-slate-600">
                        {q.resolvedBy ? (
                          <div>
                            <div className="font-semibold text-slate-800">
                              {q.resolvedBy.fullName}
                            </div>
                            {q.resolutionNote && (
                              <div className="mt-0.5 text-slate-600">
                                {q.resolutionNote}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        {allowed && q.status !== 'RESOLVED' ? (
                          <div className="inline-flex items-center gap-2">
                            {q.status === 'OPEN' && (
                              <button
                                onClick={() =>
                                  handleStatusUpdate(q, 'IN_PROGRESS')
                                }
                                disabled={submitting}
                                className="px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
                              >
                                In Progress
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setResolvingItem(q);
                                setResolutionNote(q.resolutionNote || '');
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition"
                            >
                              Resolve
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {q.status === 'RESOLVED' ? 'Closed' : 'View only'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Resolve Modal */}
      {resolvingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Resolve Query
              </h2>
              <button
                onClick={() => setResolvingItem(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 text-sm space-y-1">
              <div className="text-xs font-semibold text-slate-500">
                {resolvingItem.department.name} • {resolvingItem.raisedBy.fullName} (
                {resolvingItem.raisedBy.employeeCode})
              </div>
              <p className="text-slate-800 whitespace-pre-wrap">
                {resolvingItem.description}
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Resolution Note
              </label>
              <textarea
                rows={4}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Enter resolution details or remarks..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rpc-navy/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setResolvingItem(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  handleStatusUpdate(resolvingItem, 'RESOLVED', resolutionNote)
                }
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-60"
              >
                {submitting ? 'Resolving...' : 'Confirm Resolve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
