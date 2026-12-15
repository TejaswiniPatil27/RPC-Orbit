import React, { useEffect, useState } from 'react';
import { api } from '../api/client';

export const SettingsPage: React.FC = () => {
  const [weeklyOffs, setWeeklyOffs] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [deptName, setDeptName] = useState('');

  const load = async () => {
    const [wRes, dRes] = await Promise.all([
      api.get('/attendance/weekly-offs'),
      api.get('/settings/departments'),
    ]);
    setWeeklyOffs(wRes.data);
    setDepartments(dRes.data);
  };

  useEffect(() => {
    load().catch(console.error);
  }, []);

  const toggleWeeklyOff = async (dayOfWeek: number, current: boolean) => {
    await api.patch(`/attendance/weekly-offs/${dayOfWeek}`, { isWeeklyOff: !current });
    load();
  };

  const addDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) return;
    await api.post('/settings/departments', { name: deptName.trim() });
    setDeptName('');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings &amp; Weekly Offs</h2>
        <p className="text-sm text-slate-500">Admin-configurable weekly offs &amp; master departments</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-3">
          <h3 className="font-semibold text-slate-800">Weekly Off Configuration</h3>
          <div className="space-y-2">
            {weeklyOffs.map((w) => (
              <div key={w.id} className="flex items-center justify-between py-2 border-b border-slate-100 text-sm">
                <span className="font-medium text-slate-700">{w.label}</span>
                <button
                  onClick={() => toggleWeeklyOff(w.dayOfWeek, w.isWeeklyOff)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    w.isWeeklyOff ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {w.isWeeklyOff ? 'Weekly Off' : 'Working Day'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
          <h3 className="font-semibold text-slate-800">Departments</h3>
          <form onSubmit={addDepartment} className="flex gap-2">
            <input
              placeholder="New Department Name"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              className="flex-1 px-3 py-2 border rounded-lg text-sm"
            />
            <button type="submit" className="px-4 py-2 bg-rpc-navy text-white rounded-lg text-sm">
              Add
            </button>
          </form>
          <ul className="space-y-1.5 text-sm">
            {departments.map((d) => (
              <li key={d.id} className="py-1.5 px-3 bg-slate-50 rounded-lg">
                {d.name}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
