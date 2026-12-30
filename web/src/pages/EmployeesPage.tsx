import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Search, UserMinus } from 'lucide-react';
import { api } from '../api/client';

const getDefaultForm = () => ({
  fullName: '',
  loginEmail: '',
  role: 'EMPLOYEE',
  employmentType: 'FULL_TIME',
  departmentId: '',
  designationId: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  mobileNumber: '',
  personalEmail: '',
  reportingManagerId: '',
  address: '',
  shiftStartTime: '10:00',
  shiftEndTime: '18:30',
  graceMinutes: 15,
  isFlexibleShift: false,
  isWfhDefault: false,
  remarks: '',
});

export const EmployeesPage: React.FC = () => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [designations, setDesignations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<{ id: string; employeeCode: string } | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [exitTarget, setExitTarget] = useState<any | null>(null);

  const [form, setForm] = useState(getDefaultForm());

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

  const openCreateModal = () => {
    setEditingEmployee(null);
    setForm(getDefaultForm());
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = async (emp: any) => {
    setFormError(null);
    setLoadingEditId(emp.id);
    try {
      const { data } = await api.get(`/employees/${emp.id}`);
      setEditingEmployee({ id: data.id, employeeCode: data.employeeCode });
      setForm({
        fullName: data.fullName || '',
        loginEmail: data.loginEmail || '',
        role: data.role || 'EMPLOYEE',
        employmentType: data.employmentType || 'FULL_TIME',
        departmentId: data.departmentId || '',
        designationId: data.designationId || '',
        joiningDate: data.joiningDate ? String(data.joiningDate).slice(0, 10) : '',
        mobileNumber: data.mobileNumber || '',
        personalEmail: data.personalEmail || '',
        reportingManagerId: data.reportingManagerId || '',
        address: data.address || '',
        shiftStartTime: data.shiftStartTime || '10:00',
        shiftEndTime: data.shiftEndTime || '18:30',
        graceMinutes: typeof data.graceMinutes === 'number' ? data.graceMinutes : 15,
        isFlexibleShift: Boolean(data.isFlexibleShift),
        isWfhDefault: Boolean(data.isWfhDefault),
        remarks: data.remarks || '',
      });
      setShowModal(true);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      alert(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to load employee details');
    } finally {
      setLoadingEditId(null);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingEmployee(null);
    setForm(getDefaultForm());
    setFormError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);

    try {
      const payload: Record<string, any> = {
        fullName: form.fullName.trim(),
        role: form.role,
        employmentType: form.employmentType,
        departmentId: form.departmentId || null,
        designationId: form.designationId || null,
        joiningDate: form.joiningDate || undefined,
        mobileNumber: form.mobileNumber.trim() || null,
        personalEmail: form.personalEmail.trim() || null,
        reportingManagerId: form.reportingManagerId || null,
        address: form.address.trim() || null,
        shiftStartTime: form.shiftStartTime,
        shiftEndTime: form.shiftEndTime,
        graceMinutes: Number(form.graceMinutes) || 0,
        isFlexibleShift: form.isFlexibleShift,
        isWfhDefault: form.isWfhDefault,
        remarks: form.remarks.trim() || null,
      };

      if (editingEmployee) {
        payload.id = editingEmployee.id;
      } else {
        payload.loginEmail = form.loginEmail.trim();
      }

      await api.post('/employees', payload);
      closeModal();
      await load();
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      setFormError(Array.isArray(msg) ? msg.join(', ') : msg || 'Failed to save employee');
    } finally {
      setSaving(false);
    }
  };

  const handleExit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exitTarget) return;
    await api.post(`/employees/${exitTarget.id}/exit`, exitForm);
    setExitTarget(null);
    load();
  };

  const isEditMode = Boolean(editingEmployee);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Employee Master</h2>
          <p className="text-sm text-slate-500">Permanent Employee IDs, login accounts &amp; exit lifecycle</p>
        </div>
        <button
          onClick={openCreateModal}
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
                  <div className="flex items-center gap-3 whitespace-nowrap">
                    <button
                      onClick={() => openEditModal(emp)}
                      disabled={loadingEditId === emp.id}
                      className="inline-flex items-center gap-1 text-xs text-rpc-navy hover:underline disabled:opacity-50"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      {loadingEditId === emp.id ? 'Loading...' : 'Edit'}
                    </button>
                    {emp.employmentStatus === 'ACTIVE' && (
                      <button
                        onClick={() => setExitTarget(emp)}
                        className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                      >
                        <UserMinus className="w-3.5 h-3.5" /> Process Exit
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-xl p-4 sm:p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              {isEditMode ? `Edit Employee (${editingEmployee?.employeeCode})` : 'Add New Employee'}
            </h3>

            {formError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {isEditMode && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Employee ID</label>
                  <input
                    disabled
                    value={editingEmployee?.employeeCode || ''}
                    className="w-full px-3 py-2 border rounded-lg text-sm bg-slate-100 text-slate-600 font-mono"
                  />
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name *</label>
                <input
                  required
                  placeholder="Full Name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Login Email {isEditMode ? '(cannot be changed)' : '*'}
                </label>
                <input
                  required={!isEditMode}
                  disabled={isEditMode}
                  placeholder="employeename@rpc.com"
                  value={form.loginEmail}
                  onChange={(e) => setForm({ ...form, loginEmail: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${
                    isEditMode ? 'bg-slate-100 text-slate-600' : ''
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Department</label>
                <select
                  value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Designation</label>
                <select
                  value={form.designationId}
                  onChange={(e) => setForm({ ...form, designationId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="">Select Designation</option>
                  {designations.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="EMPLOYEE">EMPLOYEE</option>
                  <option value="ADMIN_HR">ADMIN_HR</option>
                  <option value="MANAGEMENT">MANAGEMENT</option>
                  <option value="ACCOUNTS">ACCOUNTS</option>
                  <option value="LEGAL">LEGAL</option>
                  <option value="COMPLIANCE">COMPLIANCE</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Employment Type</label>
                <select
                  value={form.employmentType}
                  onChange={(e) => setForm({ ...form, employmentType: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="FULL_TIME">FULL_TIME</option>
                  <option value="PART_TIME">PART_TIME</option>
                  <option value="CONTRACTUAL">CONTRACTUAL</option>
                  <option value="CLIENT_SITE">CLIENT_SITE</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Joining Date *</label>
                <input
                  required
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Reporting Manager</label>
                <select
                  value={form.reportingManagerId}
                  onChange={(e) => setForm({ ...form, reportingManagerId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                >
                  <option value="">None</option>
                  {employees
                    .filter((e) => e.id !== editingEmployee?.id)
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.fullName} ({e.employeeCode})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Mobile Number</label>
                <input
                  placeholder="Mobile Number"
                  value={form.mobileNumber}
                  onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Personal Email</label>
                <input
                  type="email"
                  placeholder="personal@example.com"
                  value={form.personalEmail}
                  onChange={(e) => setForm({ ...form, personalEmail: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Shift Start Time</label>
                <input
                  type="time"
                  value={form.shiftStartTime}
                  onChange={(e) => setForm({ ...form, shiftStartTime: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Shift End Time</label>
                <input
                  type="time"
                  value={form.shiftEndTime}
                  onChange={(e) => setForm({ ...form, shiftEndTime: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Grace Minutes</label>
                <input
                  type="number"
                  min={0}
                  value={form.graceMinutes}
                  onChange={(e) => setForm({ ...form, graceMinutes: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:gap-6 pt-2 sm:pt-5">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isFlexibleShift}
                    onChange={(e) => setForm({ ...form, isFlexibleShift: e.target.checked })}
                  />
                  Flexible Shift
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isWfhDefault}
                    onChange={(e) => setForm({ ...form, isWfhDefault: e.target.checked })}
                  />
                  WFH Default
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Address</label>
                <textarea
                  rows={2}
                  placeholder="Address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Remarks</label>
                <textarea
                  rows={2}
                  placeholder="Remarks"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-2 text-sm border rounded-lg disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm bg-rpc-navy text-white rounded-lg hover:bg-blue-900 disabled:opacity-50"
              >
                {saving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Create Employee'}
              </button>
            </div>
          </form>
        </div>
      )}

      {exitTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleExit} className="bg-white rounded-xl p-4 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-4">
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
