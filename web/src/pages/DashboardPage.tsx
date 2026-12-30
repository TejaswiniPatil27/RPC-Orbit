import React, { useEffect, useState } from 'react';
import { Users, UserCheck, UserX, Home, Clock, AlertTriangle, CheckSquare, Calendar } from 'lucide-react';
import { api } from '../api/client';

interface DashboardSummary {
  totalActiveEmployees: number;
  present: number;
  absent: number;
  onLeave: number;
  workFromHome: number;
  late: number;
  pendingTasks: number;
  overdueTasks: number;
  pendingApprovals: number;
  pendingLeaves: number;
  pendingCorrections: number;
  pendingWfh: number;
  upcomingHolidays: { id: string; name: string; date: string }[];
}

export const DashboardPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/reports/dashboard')
      .then((res) => setSummary(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-slate-500">Loading Today&apos;s Office Dashboard...</div>;
  if (!summary) return <div className="text-red-500">Failed to load dashboard summary.</div>;

  const cards = [
    { label: 'Total Active Employees', value: summary.totalActiveEmployees, icon: Users, color: 'bg-blue-50 text-blue-700' },
    {
      label: 'Present Today',
      value: summary.present,
      subtitle: summary.workFromHome > 0 ? `Includes ${summary.workFromHome} WFH` : undefined,
      icon: UserCheck,
      color: 'bg-emerald-50 text-emerald-700',
    },
    { label: 'Absent', value: summary.absent, icon: UserX, color: 'bg-rose-50 text-rose-700' },
    { label: 'On Leave', value: summary.onLeave, icon: Calendar, color: 'bg-amber-50 text-amber-700' },
    { label: 'Work From Home (Live)', value: summary.workFromHome, icon: Home, color: 'bg-indigo-50 text-indigo-700' },
    { label: 'Late Marks Today', value: summary.late, icon: Clock, color: 'bg-orange-50 text-orange-700' },
    { label: 'Pending Tasks', value: summary.pendingTasks, icon: CheckSquare, color: 'bg-cyan-50 text-cyan-700' },
    { label: 'Pending Approvals', value: summary.pendingApprovals, icon: AlertTriangle, color: 'bg-purple-50 text-purple-700' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Today&apos;s Office Dashboard</h2>
        <p className="text-sm text-slate-500">Live workforce snapshot for R P Consultants &amp; Services</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{c.label}</p>
                <p className="text-3xl font-bold text-slate-900 mt-1">{c.value}</p>
                {c.subtitle && <p className="text-xs text-slate-500 mt-1">{c.subtitle}</p>}
              </div>
              <div className={`p-3 rounded-xl ${c.color}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3">Pending Approvals Breakdown</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Leave Applications</span>
              <span className="font-semibold text-slate-900">{summary.pendingLeaves}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">Attendance Corrections</span>
              <span className="font-semibold text-slate-900">{summary.pendingCorrections}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-600">WFH Requests</span>
              <span className="font-semibold text-slate-900">{summary.pendingWfh}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-rose-600 font-medium">Overdue Tasks</span>
              <span className="font-semibold text-rose-600">{summary.overdueTasks}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-3">Upcoming Holidays</h3>
          {summary.upcomingHolidays.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming holidays configured.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {summary.upcomingHolidays.map((h) => (
                <li key={h.id} className="flex justify-between py-2 border-b border-slate-100 last:border-none">
                  <span className="font-medium text-slate-800">{h.name}</span>
                  <span className="text-slate-500">{new Date(h.date).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
