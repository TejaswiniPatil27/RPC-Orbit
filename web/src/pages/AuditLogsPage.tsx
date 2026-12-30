import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

interface AuditActor {
  id: string;
  employeeCode: string;
  fullName: string;
  role: string;
}

interface AuditLogEntry {
  id: string;
  actorId?: string | null;
  actor?: AuditActor | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  ipAddress?: string | null;
  createdAt: string;
}

const ENTITY_TYPES = [
  'Task',
  'TaskComment',
  'Attendance',
  'DailyWorkStatus',
  'AttendanceCorrection',
  'WfhRequest',
  'GeofenceLocation',
  'WeeklyOffConfig',
  'LeaveRequest',
  'LeaveRuleConfig',
  'Holiday',
  'Employee',
  'Document',
  'Department',
  'Designation',
  'Announcement',
  'RoleEmailMapping',
  'Auth',
];

function parsePlatformAndIp(raw?: string | null): { platform?: string; ip?: string } {
  if (!raw) return {};
  const match = raw.match(/^\[(web|mobile)\]\s*(.*)$/i);
  if (match) {
    return { platform: match[1].toLowerCase(), ip: match[2] || undefined };
  }
  return { ip: raw };
}

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [entityType, setEntityType] = useState('');
  const [platform, setPlatform] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (entityType) params.entityType = entityType;
      if (platform) params.platform = platform;
      if (search.trim()) params.search = search.trim();
      if (from) params.from = from;
      if (to) params.to = to;
      const res = await api.get('/audit-logs', { params });
      setLogs(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [entityType, platform, search, from, to]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const resetFilters = () => {
    setEntityType('');
    setPlatform('');
    setSearch('');
    setFrom('');
    setTo('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Audit Logs</h2>
          <p className="text-sm text-slate-500">
            Immutable record of Tasks, Attendance, and system actions across Web &amp; Mobile
          </p>
        </div>
        <button
          onClick={fetchLogs}
          className="px-3 py-2 text-sm font-medium bg-rpc-navy text-white rounded-lg hover:opacity-95 transition"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search actor, action, ID..."
          className="sm:col-span-2 lg:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rpc-blue"
        />
        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Entities</option>
          {ENTITY_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Platforms</option>
          <option value="web">Web</option>
          <option value="mobile">Mobile</option>
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          aria-label="From date"
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
        />
        <div className="flex gap-2">
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="To date"
            className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
          {(entityType || platform || search || from || to) && (
            <button
              onClick={resetFilters}
              className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Timestamp</th>
              <th className="px-4 py-3 font-semibold">Actor</th>
              <th className="px-4 py-3 font-semibold">Action</th>
              <th className="px-4 py-3 font-semibold">Entity</th>
              <th className="px-4 py-3 font-semibold">Entity ID</th>
              <th className="px-4 py-3 font-semibold">Source</th>
              <th className="px-4 py-3 font-semibold text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">
                  {loading ? 'Loading audit logs...' : 'No audit logs found matching the filters.'}
                </td>
              </tr>
            ) : (
              logs.map((log) => {
                const { platform: srcPlatform, ip } = parsePlatformAndIp(log.ipAddress);
                const hasPayload = log.before != null || log.after != null;
                return (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium">
                      {log.actor ? `${log.actor.fullName} (${log.actor.employeeCode})` : 'System'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-mono text-xs">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">{log.entityType}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{log.entityId}</td>
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        {srcPlatform && (
                          <span
                            className={`px-2 py-0.5 rounded font-medium uppercase text-[10px] ${
                              srcPlatform === 'mobile'
                                ? 'bg-purple-50 text-purple-700'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {srcPlatform}
                          </span>
                        )}
                        {ip && <span className="text-slate-400 font-mono">{ip}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {hasPayload ? (
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="px-2.5 py-1 text-xs font-medium text-rpc-blue hover:bg-rpc-light rounded-md transition"
                        >
                          View Diff
                        </button>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-xl">
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="font-bold text-slate-900">
                  {selectedLog.action} • {selectedLog.entityType}
                </h3>
                <p className="text-xs text-slate-500 font-mono">{selectedLog.entityId}</p>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Close
              </button>
            </div>
            <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Before
                </h4>
                <pre className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs overflow-x-auto max-h-96">
                  {selectedLog.before != null
                    ? JSON.stringify(selectedLog.before, null, 2)
                    : 'null'}
                </pre>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  After
                </h4>
                <pre className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs overflow-x-auto max-h-96">
                  {selectedLog.after != null
                    ? JSON.stringify(selectedLog.after, null, 2)
                    : 'null'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
