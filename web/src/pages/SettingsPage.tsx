import React, { useEffect, useState } from 'react';
import { api } from '../api/client';

interface LeaveRulesForm {
  annualPaidLeaveQuota: number;
  quotaWindowStartMonth: number;
  quotaWindowEndMonth: number;
  sickLeaveMedCertMinDays: number;
  enableSandwichLeaveFlag: boolean;
  halfDayHours: number;
}

export const SettingsPage: React.FC = () => {
  const [weeklyOffs, setWeeklyOffs] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [deptName, setDeptName] = useState('');
  const [leaveRules, setLeaveRules] = useState<LeaveRulesForm | null>(null);
  const [savingRules, setSavingRules] = useState(false);
  const [rulesMessage, setRulesMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    const [wRes, dRes, rRes] = await Promise.all([
      api.get('/attendance/weekly-offs'),
      api.get('/settings/departments'),
      api.get('/leaves/rules'),
    ]);
    setWeeklyOffs(wRes.data);
    setDepartments(dRes.data);
    setLeaveRules({
      annualPaidLeaveQuota: rRes.data.annualPaidLeaveQuota,
      quotaWindowStartMonth: rRes.data.quotaWindowStartMonth,
      quotaWindowEndMonth: rRes.data.quotaWindowEndMonth,
      sickLeaveMedCertMinDays: rRes.data.sickLeaveMedCertMinDays,
      enableSandwichLeaveFlag: rRes.data.enableSandwichLeaveFlag,
      halfDayHours: rRes.data.halfDayHours,
    });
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

  const saveLeaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveRules) return;
    setSavingRules(true);
    setRulesMessage(null);
    try {
      await api.patch('/leaves/rules', {
        annualPaidLeaveQuota: Number(leaveRules.annualPaidLeaveQuota),
        quotaWindowStartMonth: Number(leaveRules.quotaWindowStartMonth),
        quotaWindowEndMonth: Number(leaveRules.quotaWindowEndMonth),
        sickLeaveMedCertMinDays: Number(leaveRules.sickLeaveMedCertMinDays),
        enableSandwichLeaveFlag: leaveRules.enableSandwichLeaveFlag,
        halfDayHours: Number(leaveRules.halfDayHours),
      });
      setRulesMessage({ type: 'success', text: 'Leave rules saved successfully.' });
    } catch (err: any) {
      setRulesMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save leave rules.',
      });
    } finally {
      setSavingRules(false);
    }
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
          <form onSubmit={addDepartment} className="flex flex-col sm:flex-row gap-2">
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

      {leaveRules && (
        <form onSubmit={saveLeaveRules} className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-800">Leave Rules &amp; Limits</h3>
              <p className="text-xs text-slate-500">Configure annual paid leave quota, medical certificate threshold, and half-day hours</p>
            </div>
            <button
              type="submit"
              disabled={savingRules}
              className="px-4 py-2 bg-rpc-navy text-white rounded-lg text-sm font-medium disabled:opacity-60"
            >
              {savingRules ? 'Saving...' : 'Save Rules'}
            </button>
          </div>

          {rulesMessage && (
            <div
              className={`px-3 py-2 rounded-lg text-xs font-medium ${
                rulesMessage.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}
            >
              {rulesMessage.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Annual Paid Leave Quota (Days)</label>
              <input
                type="number"
                min={0}
                value={leaveRules.annualPaidLeaveQuota}
                onChange={(e) => setLeaveRules({ ...leaveRules, annualPaidLeaveQuota: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Quota Window Start Month (1–12)</label>
              <input
                type="number"
                min={1}
                max={12}
                value={leaveRules.quotaWindowStartMonth}
                onChange={(e) => setLeaveRules({ ...leaveRules, quotaWindowStartMonth: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Quota Window End Month (1–12)</label>
              <input
                type="number"
                min={1}
                max={12}
                value={leaveRules.quotaWindowEndMonth}
                onChange={(e) => setLeaveRules({ ...leaveRules, quotaWindowEndMonth: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Sick Leave Med Cert Min Days</label>
              <input
                type="number"
                min={1}
                value={leaveRules.sickLeaveMedCertMinDays}
                onChange={(e) => setLeaveRules({ ...leaveRules, sickLeaveMedCertMinDays: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Half-Day Hours</label>
              <input
                type="number"
                min={1}
                max={12}
                value={leaveRules.halfDayHours}
                onChange={(e) => setLeaveRules({ ...leaveRules, halfDayHours: Number(e.target.value) })}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={leaveRules.enableSandwichLeaveFlag}
                  onChange={(e) => setLeaveRules({ ...leaveRules, enableSandwichLeaveFlag: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300"
                />
                <span className="text-sm font-medium text-slate-700">Enable Sandwich Leave Flag</span>
              </label>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
