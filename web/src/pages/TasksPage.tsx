import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../api/client';

export const TasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    dueDate: '',
    assigneeId: '',
    departmentId: '',
  });

  const load = async () => {
    const [tRes, eRes, dRes] = await Promise.all([
      api.get('/tasks'),
      api.get('/employees'),
      api.get('/settings/departments'),
    ]);
    setTasks(tRes.data);
    setEmployees(eRes.data);
    setDepartments(dRes.data);
  };

  useEffect(() => {
    load().catch(console.error);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/tasks', {
      ...form,
      assigneeId: form.assigneeId || undefined,
      departmentId: form.departmentId || undefined,
      dueDate: form.dueDate || undefined,
    });
    setShowCreate(false);
    setForm({ title: '', description: '', priority: 'MEDIUM', dueDate: '', assigneeId: '', departmentId: '' });
    load();
  };

  const updateStatus = async (id: string, status: string) => {
    await api.patch(`/tasks/${id}/status`, { status });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Task Management</h2>
          <p className="text-sm text-slate-500">Assign &amp; track employee and department tasks</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-rpc-navy text-white rounded-lg text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> New Task
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Task #</th>
              <th className="px-4 py-3 font-semibold">Title</th>
              <th className="px-4 py-3 font-semibold">Assignee / Dept</th>
              <th className="px-4 py-3 font-semibold">Priority</th>
              <th className="px-4 py-3 font-semibold">Due Date</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tasks.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-mono font-semibold text-rpc-navy">{t.taskNumber}</td>
                <td className="px-4 py-3 font-medium">{t.title}</td>
                <td className="px-4 py-3 text-xs">
                  {t.assignee ? `${t.assignee.fullName}` : t.department?.name || '-'}
                </td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100">{t.priority}</span>
                </td>
                <td className="px-4 py-3 text-xs">
                  {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '-'}
                </td>
                <td className="px-4 py-3">
                  <select
                    value={t.status}
                    onChange={(e) => updateStatus(t.id, e.target.value)}
                    className="px-2 py-1 border rounded text-xs bg-white"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="ON_HOLD">ON_HOLD</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreate} className="bg-white rounded-xl p-6 w-full max-w-md space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Create Task</h3>
            <input
              required
              placeholder="Task Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
            <textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <select
                value={form.assigneeId}
                onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Assign Employee</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.fullName}</option>
                ))}
              </select>
              <select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Or Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm border rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-rpc-navy text-white rounded-lg">
                Create Task
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
