import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../api/client';

export const RoleEmailsPage: React.FC = () => {
  const [roleEmails, setRoleEmails] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [newEmployeeId, setNewEmployeeId] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');

  const load = async () => {
    const [reRes, empRes] = await Promise.all([api.get('/role-emails'), api.get('/employees')]);
    setRoleEmails(reRes.data);
    setEmployees(empRes.data.filter((e: any) => e.employmentStatus === 'ACTIVE'));
  };

  useEffect(() => {
    load().catch(console.error);
  }, []);

  const handleReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    await api.post(`/role-emails/${selected.id}/reassign`, {
      newEmployeeId: newEmployeeId || null,
      effectiveDate,
      reason,
    });
    setSelected(null);
    setReason('');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Role Email Management</h2>
        <p className="text-sm text-slate-500">Reusable departmental/post-based emails &amp; assignment history</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Role Email</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Current Holder</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {roleEmails.map((re) => (
              <tr key={re.id}>
                <td className="px-4 py-3 font-mono font-medium text-rpc-navy">{re.email}</td>
                <td className="px-4 py-3">{re.department?.name || '-'}</td>
                <td className="px-4 py-3">
                  {re.currentEmployee
                    ? `${re.currentEmployee.fullName} (${re.currentEmployee.employeeCode})`
                    : 'Unassigned'}
                </td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                    {re.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => {
                      setSelected(re);
                      setNewEmployeeId(re.currentEmployeeId || '');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rpc-blue hover:underline"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reassign
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleReassign} className="bg-white rounded-xl p-4 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Reassign {selected.email}</h3>
            <select
              value={newEmployeeId}
              onChange={(e) => setNewEmployeeId(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            >
              <option value="">-- Release / Unassign --</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeCode})
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
            <textarea
              required
              placeholder="Reason / authorization remarks"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSelected(null)} className="px-4 py-2 text-sm border rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-rpc-navy text-white rounded-lg">
                Save Reassignment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
