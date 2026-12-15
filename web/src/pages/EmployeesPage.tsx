import React, { useEffect, useState } from 'react';
import { Plus, Search, UserMinus } from 'lucide-react';
import { api } from '../api/client';

export const EmployeesPage: React.FC = () => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [exitTarget, setExitTarget] = useState<any | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    loginEmail: '',
    role: 'EMPLOYEE',
    departmentId: '',
    designationId: '',
    joiningDate: new Date().toISOString().slice(0, 10),
    mobileNumber: '',
    shiftStartTime: '10:00',
    shiftEndTime: '18:30',
  });

  const [exitForm, setExitForm] = useState({
    employmentStatus: 'RELIEVED',
    exitDate: new Date().toISOString().slice(0, 10),
    exitReason: '',
  });

  const load = async () => {
    const [empRes, deptRes, desigRes] = await Promise.all([
      api.get('/employees', { params: { search: search || undefined } }),
      api.get('/settings/departments'),
      api.get('/settings/designations'),
    ]);
    setEmployees(empRes.data);
    setDepartments(deptRes.data);
    setDesignations(desigRes.data);
  };

  useEffect(() => {
    load().catch(console.error);
  }, [search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/employees', form);
    setShowCreate(false);
    setForm({
      fullName: '',
      loginEmail: '',
      role: 'EMPLOYEE',
      departmentId: '',
      designationId: '',
      joiningDate: new Date().toISOString().slice(0, 10),
      mobileNumber: '',
      shiftStartTime: '10:00',
      shiftEndTime: '18:30',
    });
    load();
  };

  const handleExit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exitTarget) return;
    await api.post(`/employees/${exitTarget.id}/exit`, exitForm);
    setExitTarget(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Employee Master</h2>
          <p className="text-sm text-slate-500">Permanent Employee IDs, login accounts &amp; exit lifecycle</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-rpc-navy text-white rounded-lg text-sm font-medium hover:bg-blue-900"
        >
          <Plus className="w-4 h-4" /> Add Employee
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
        <input
          type="text"
          placeholder="Search by name, EMP ID, or login email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 bg-white text-sm"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Emp ID</th>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Login Email</th>
              <th className="px-4 py-3 font-semibold">Department</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Shift</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map((emp) => (
              <tr key={emp.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-semibold text-rpc-navy">{emp.employeeCode}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{emp.fullName}</td>
                <td className="px-4 py-3 text-slate-600">{emp.loginEmail}</td>
                <td className="px-4 py-3 text-slate-600">{emp.department?.name || '-'}</td>
                <td className="px-4 py-3 text-slate-600">{emp.role}</td>
                <td className="px-4 py-3 text-slate-600">
                  {emp.isFlexibleShift ? 'Flexible' : `${emp.shiftStartTime}–${emp.shiftEndTime}`}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      emp.employmentStatus === 'ACTIVE'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {emp.employmentStatus}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {emp.employmentStatus === 'ACTIVE' && (
                    <button
                      onClick={() => setExitTarget(emp)}
                      className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                    >
                      <UserMinus className="w-3.5 h-3.5" /> Process Exit
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreate} className="bg-white rounded-xl p-6 w-full max-w-lg space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Add New Employee</h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Full Name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="col-span-2 px-3 py-2 border rounded-lg text-sm"
              />
              <input
                required
                placeholder="employeename@rpc.com"
                value={form.loginEmail}
                onChange={(e) => setForm({ ...form, loginEmail: e.target.value })}
                className="col-span-2 px-3 py-2 border rounded-lg text-sm"
              />
              <select
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Select Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select
                value={form.designationId}
                onChange={(e) => setForm({ ...form, designationId: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="">Select Designation</option>
                {designations.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              >
                <option value="EMPLOYEE">EMPLOYEE</option>
                <option value="ADMIN_HR">ADMIN_HR</option>
                <option value="MANAGEMENT">MANAGEMENT</option>
                <option value="ACCOUNTS">ACCOUNTS</option>
                <option value="LEGAL">LEGAL</option>
                <option value="COMPLIANCE">COMPLIANCE</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
              </select>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className="px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm border rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-rpc-navy text-white rounded-lg">
                Create Employee
              </button>
            </div>
          </form>
        </div>
      )}

      {exitTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleExit} className="bg-white rounded-xl p-6 w-full max-w-md space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Process Exit: {exitTarget.fullName} ({exitTarget.employeeCode})
            </h3>
            <p className="text-xs text-slate-500">
              Disables login, archives individual email, and releases assigned role email(s) while retaining all historical records.
            </p>
            <select
              value={exitForm.employmentStatus}
              onChange={(e) => setExitForm({ ...exitForm, employmentStatus: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            >
              <option value="ON_NOTICE">On Notice</option>
              <option value="RESIGNED">Resigned</option>
              <option value="RELIEVED">Relieved</option>
              <option value="TERMINATED">Terminated</option>
            </select>
            <input
              type="date"
              required
              value={exitForm.exitDate}
              onChange={(e) => setExitForm({ ...exitForm, exitDate: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
            <textarea
              required
              placeholder="Exit reason / remarks..."
              value={exitForm.exitReason}
              onChange={(e) => setExitForm({ ...exitForm, exitReason: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setExitTarget(null)} className="px-4 py-2 text-sm border rounded-lg">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-sm bg-rose-600 text-white rounded-lg">
                Confirm Exit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
