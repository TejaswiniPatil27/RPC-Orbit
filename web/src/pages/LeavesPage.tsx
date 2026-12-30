import React, { useEffect, useState } from 'react';
import { Check, X, Trash2 } from 'lucide-react';
import { api } from '../api/client';

export const LeavesPage: React.FC = () => {
  const [leaves, setLeaves] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [holidayForm, setHolidayForm] = useState({ name: '', date: '' });

  const load = async () => {
    const [lRes, hRes] = await Promise.all([api.get('/leaves'), api.get('/leaves/holidays')]);
    setLeaves(lRes.data);
    setHolidays(hRes.data);
  };

  useEffect(() => {
    load().catch(console.error);
  }, []);

  const reviewLeave = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await api.patch(`/leaves/${id}/review`, { status, remarks: `Reviewed via Admin Panel` });
    load();
  };

  const addHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/leaves/holidays', holidayForm);
    setHolidayForm({ name: '', date: '' });
    load();
  };

  const deleteHoliday = async (id: string) => {
    await api.delete(`/leaves/holidays/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Leaves &amp; Holiday Calendar</h2>
        <p className="text-sm text-slate-500">Approve leave requests &amp; manage company holidays</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Employee</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Dates</th>
              <th className="px-4 py-3 font-semibold">Days</th>
              <th className="px-4 py-3 font-semibold">Flags</th>
              <th className="px-4 py-3 font-semibold">Reason</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leaves.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 font-medium">
                  {l.employee?.fullName} ({l.employee?.employeeCode})
                </td>
                <td className="px-4 py-3">{l.leaveType}</td>
                <td className="px-4 py-3 text-xs">
                  {new Date(l.startDate).toLocaleDateString()} – {new Date(l.endDate).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">{l.totalDays}</td>
                <td className="px-4 py-3 text-xs space-x-1">
                  {l.isSandwichFlagged && (
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded">Sandwich</span>
                  )}
                  {l.isSickLeave && (
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded">Sick</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs max-w-xs truncate">{l.reason}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100">{l.status}</span>
                </td>
                <td className="px-4 py-3">
                  {l.status === 'PENDING' && (
                    <div className="flex gap-1.5">
                      <button onClick={() => reviewLeave(l.id, 'APPROVED')} className="p-1.5 bg-emerald-100 text-emerald-700 rounded">
                        <Check className="w-4 h-4" />
                      </button>
                      <button onClick={() => reviewLeave(l.id, 'REJECTED')} className="p-1.5 bg-rose-100 text-rose-700 rounded">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
        <h3 className="font-semibold text-slate-800">Company Holiday Calendar</h3>
        <form onSubmit={addHoliday} className="flex flex-wrap gap-3">
          <input
            required
            placeholder="Holiday Name"
            value={holidayForm.name}
            onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
            className="px-3 py-2 border rounded-lg text-sm w-full sm:flex-1 sm:min-w-[200px]"
          />
          <input
            type="date"
            required
            value={holidayForm.date}
            onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })}
            className="px-3 py-2 border rounded-lg text-sm"
          />
          <button type="submit" className="px-4 py-2 bg-rpc-navy text-white rounded-lg text-sm font-medium">
            Add Holiday
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {holidays.map((h) => (
            <div key={h.id} className="p-3 border rounded-lg flex items-center justify-between text-sm">
              <div>
                <p className="font-medium text-slate-800">{h.name}</p>
                <p className="text-xs text-slate-500">{new Date(h.date).toLocaleDateString()}</p>
              </div>
              <button onClick={() => deleteHoliday(h.id)} className="text-slate-400 hover:text-rose-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
