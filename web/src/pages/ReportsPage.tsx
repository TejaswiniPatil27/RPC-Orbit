import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { api } from '../api/client';

export const ReportsPage: React.FC = () => {
  const today = new Date().toISOString().slice(0, 10);
  const currentMonth = today.slice(0, 7);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);

  const [month, setMonth] = useState(currentMonth);
  const [departmentId, setDepartmentId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [departments, setDepartments] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [leaveReport, setLeaveReport] = useState<{ summary: any; records: any[] } | null>(null);
  const [loadingLeaves, setLoadingLeaves] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/settings/departments'), api.get('/employees')])
      .then(([dRes, eRes]) => {
        setDepartments(dRes.data);
        setEmployees(eRes.data);
      })
      .catch(console.error);
  }, []);

  const loadLeaveReport = async () => {
    setLoadingLeaves(true);
    try {
      const res = await api.get('/reports/leaves', {
        params: {
          month,
          ...(departmentId ? { departmentId } : {}),
          ...(employeeId ? { employeeId } : {}),
        },
      });
      setLeaveReport(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingLeaves(false);
    }
  };

  useEffect(() => {
    loadLeaveReport();
  }, [month, departmentId, employeeId]);

  const filteredEmployees = departmentId
    ? employees.filter((e) => e.departmentId === departmentId || e.department?.id === departmentId)
    : employees;

  const downloadFile = async (type: 'excel' | 'pdf') => {
    const res = await api.get(`/reports/attendance/${type}`, {
      params: { startDate, endDate },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rpc-orbit-attendance-${startDate}-${endDate}.${type === 'excel' ? 'xlsx' : 'pdf'}`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const downloadLeaveFile = async (type: 'excel' | 'pdf') => {
    const res = await api.get(`/reports/leaves/${type}`, {
      params: {
        month,
        ...(departmentId ? { departmentId } : {}),
        ...(employeeId ? { employeeId } : {}),
      },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rpc-orbit-leaves-${month}.${type === 'excel' ? 'xlsx' : 'pdf'}`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Reports &amp; Exports</h2>
        <p className="text-sm text-slate-500">Export attendance &amp; daily work status reports to Excel or PDF</p>
      </div>

      <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 max-w-xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={() => downloadFile('excel')}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 w-full sm:w-auto"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Excel (.xlsx)
          </button>
          <button
            onClick={() => downloadFile('pdf')}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-600 text-white rounded-lg text-sm font-medium hover:bg-rose-700 w-full sm:w-auto"
          >
            <FileText className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 sm:p-6 border border-slate-200 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-800">Leave Reports</h3>
            <p className="text-xs text-slate-500">Filter and export leave records by month, department, and employee</p>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <button
              onClick={() => downloadLeaveFile('excel')}
              className="flex items-center gap-2 px-3.5 py-2 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export Excel
            </button>
            <button
              onClick={() => downloadLeaveFile('pdf')}
              className="flex items-center gap-2 px-3.5 py-2 bg-rose-600 text-white rounded-lg text-xs font-medium hover:bg-rose-700"
            >
              <FileText className="w-4 h-4" /> Export PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Month</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Department</label>
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setEmployeeId('');
              }}
              className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Employee</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
            >
              <option value="">All Employees</option>
              {filteredEmployees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeCode})
                </option>
              ))}
            </select>
          </div>
        </div>

        {leaveReport?.summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <p className="text-slate-500">Total Requests</p>
              <p className="text-lg font-bold text-slate-800">{leaveReport.summary.totalRequests}</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
              <p className="text-emerald-700">Approved Days</p>
              <p className="text-lg font-bold text-emerald-800">{leaveReport.summary.approvedDays}</p>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
              <p className="text-amber-700">Pending Requests</p>
              <p className="text-lg font-bold text-amber-800">{leaveReport.summary.pendingRequests}</p>
            </div>
            <div className="p-3 bg-rose-50 rounded-lg border border-rose-100">
              <p className="text-rose-700">Rejected Requests</p>
              <p className="text-lg font-bold text-rose-800">{leaveReport.summary.rejectedRequests}</p>
            </div>
          </div>
        )}

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee</th>
                <th className="px-4 py-2.5 font-semibold">Department</th>
                <th className="px-4 py-2.5 font-semibold">Type</th>
                <th className="px-4 py-2.5 font-semibold">Dates</th>
                <th className="px-4 py-2.5 font-semibold">Days</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingLeaves ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                    Loading leave report...
                  </td>
                </tr>
              ) : leaveReport?.records.length ? (
                leaveReport.records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 font-medium">
                      {r.employeeName} ({r.employeeCode})
                    </td>
                    <td className="px-4 py-2.5">{r.department}</td>
                    <td className="px-4 py-2.5">{r.leaveType}</td>
                    <td className="px-4 py-2.5 text-xs">
                      {r.startDate} – {r.endDate}
                    </td>
                    <td className="px-4 py-2.5">{r.totalDays}</td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100">{r.status}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs max-w-xs truncate">{r.reason}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                    No leave records found for the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
