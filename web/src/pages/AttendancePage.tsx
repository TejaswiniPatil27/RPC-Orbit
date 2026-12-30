import React, { useEffect, useState } from 'react';
import { MapPin, Check, X, Pencil, Trash2 } from 'lucide-react';
import { api } from '../api/client';

export const AttendancePage: React.FC = () => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [records, setRecords] = useState<any[]>([]);
  const [corrections, setCorrections] = useState<any[]>([]);
  const [geofences, setGeofences] = useState<any[]>([]);
  const [gfForm, setGfForm] = useState({ name: '', latitude: '', longitude: '', radiusMeters: '200', isActive: true });
  const [editingGfId, setEditingGfId] = useState<string | null>(null);
  const [gfError, setGfError] = useState<string | null>(null);

  const load = async () => {
    const [attRes, corrRes, gfRes] = await Promise.all([
      api.get('/attendance/all', { params: { date } }),
      api.get('/attendance/corrections', { params: { status: 'PENDING' } }),
      api.get('/attendance/geofences'),
    ]);
    setRecords(attRes.data);
    setCorrections(corrRes.data);
    setGeofences(gfRes.data);
  };

  useEffect(() => {
    load().catch(console.error);
  }, [date]);

  const reviewCorrection = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await api.patch(`/attendance/corrections/${id}/review`, { status, remarks: `Reviewed by Admin` });
    load();
  };

  const resetGfForm = () => {
    setEditingGfId(null);
    setGfError(null);
    setGfForm({ name: '', latitude: '', longitude: '', radiusMeters: '200', isActive: true });
  };

  const startEditGeofence = (gf: any) => {
    setEditingGfId(gf.id);
    setGfError(null);
    setGfForm({
      name: gf.name ?? '',
      latitude: String(gf.latitude ?? ''),
      longitude: String(gf.longitude ?? ''),
      radiusMeters: String(gf.radiusMeters ?? 200),
      isActive: gf.isActive !== false,
    });
  };

  const saveGeofence = async (e: React.FormEvent) => {
    e.preventDefault();
    setGfError(null);
    const payload = {
      name: gfForm.name.trim(),
      latitude: Number(gfForm.latitude),
      longitude: Number(gfForm.longitude),
      radiusMeters: Number(gfForm.radiusMeters),
    };
    try {
      if (editingGfId) {
        await api.patch(`/attendance/geofences/${editingGfId}`, {
          ...payload,
          isActive: gfForm.isActive,
        });
      } else {
        await api.post('/attendance/geofences', payload);
      }
      resetGfForm();
      load();
    } catch (err: any) {
      setGfError(err?.response?.data?.message || 'Failed to save geofence location');
    }
  };

  const deleteGeofence = async (gf: any) => {
    if (!window.confirm(`Delete geofence "${gf.name}"?`)) return;
    setGfError(null);
    try {
      await api.delete(`/attendance/geofences/${gf.id}`);
      if (editingGfId === gf.id) {
        resetGfForm();
      }
      load();
    } catch (err: any) {
      setGfError(err?.response?.data?.message || 'Failed to delete geofence location');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Attendance &amp; Geofencing</h2>
          <p className="text-sm text-slate-500">Office Geofence, Live WFH GPS logs &amp; Daily Work Status</p>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white w-full sm:w-auto"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Employee</th>
              <th className="px-4 py-3 font-semibold">Mode</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Punch In</th>
              <th className="px-4 py-3 font-semibold">Punch Out</th>
              <th className="px-4 py-3 font-semibold">GPS</th>
              <th className="px-4 py-3 font-semibold">Daily Work Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-slate-400">
                  No attendance records for {date}.
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium">
                    {r.employee?.fullName} ({r.employee?.employeeCode})
                  </td>
                  <td className="px-4 py-3 text-xs">{r.punchInMode || '-'}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700 font-medium">
                      {r.status} {r.isLate ? `(Late ${r.lateMinutes}m)` : ''}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {r.punchInTime ? new Date(r.punchInTime).toLocaleTimeString() : '-'}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {r.punchOutTime ? new Date(r.punchOutTime).toLocaleTimeString() : '-'}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {r.punchInLat ? `${r.punchInLat.toFixed(4)}, ${r.punchInLng.toFixed(4)}` : '-'}
                  </td>
                  <td className="px-4 py-3 text-xs max-w-xs truncate">
                    {r.dailyWorkStatus?.summary || (
                      <span className="text-amber-600">Pending</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <h3 className="font-semibold text-slate-800 mb-3">Pending Correction Requests</h3>
          {corrections.length === 0 ? (
            <p className="text-sm text-slate-500">No pending correction requests.</p>
          ) : (
            <div className="space-y-3">
              {corrections.map((c) => (
                <div key={c.id} className="p-3 border rounded-lg flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm">
                    <p className="font-medium">{c.employee?.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(c.date).toLocaleDateString()} — {c.reason}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => reviewCorrection(c.id, 'APPROVED')} className="p-1.5 bg-emerald-100 text-emerald-700 rounded">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => reviewCorrection(c.id, 'REJECTED')} className="p-1.5 bg-rose-100 text-rose-700 rounded">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 space-y-4">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-rpc-blue" /> Geofence Locations (Office &amp; Client Sites)
          </h3>
          <ul className="space-y-2 text-sm">
            {geofences.map((gf) => (
              <li
                key={gf.id}
                className={`flex flex-wrap items-center justify-between gap-2 py-1.5 px-2 rounded border-b border-slate-100 ${
                  editingGfId === gf.id ? 'bg-blue-50/70' : ''
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`font-medium truncate ${gf.isActive === false ? 'text-slate-400 line-through' : ''}`}>
                    {gf.name}
                  </span>
                  {gf.isActive === false && (
                    <span className="px-1.5 py-0.5 text-[10px] rounded bg-slate-100 text-slate-500">
                      Inactive
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-slate-500">
                    {gf.latitude}, {gf.longitude} ({gf.radiusMeters}m)
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditGeofence(gf)}
                    title={`Edit ${gf.name}`}
                    className="p-1 text-slate-500 hover:text-rpc-blue hover:bg-slate-100 rounded"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteGeofence(gf)}
                    title={`Delete ${gf.name}`}
                    className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {gfError && (
            <p className="text-xs text-rose-600 bg-rose-50 px-3 py-1.5 rounded">{gfError}</p>
          )}
          <form onSubmit={saveGeofence} className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
            <input
              required
              placeholder="Location Name"
              value={gfForm.name}
              onChange={(e) => setGfForm({ ...gfForm, name: e.target.value })}
              className="sm:col-span-2 px-3 py-1.5 border rounded text-sm"
            />
            <input
              required
              type="number"
              step="any"
              placeholder="Latitude"
              value={gfForm.latitude}
              onChange={(e) => setGfForm({ ...gfForm, latitude: e.target.value })}
              className="px-3 py-1.5 border rounded text-sm"
            />
            <input
              required
              type="number"
              step="any"
              placeholder="Longitude"
              value={gfForm.longitude}
              onChange={(e) => setGfForm({ ...gfForm, longitude: e.target.value })}
              className="px-3 py-1.5 border rounded text-sm"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Radius (m)"
              value={gfForm.radiusMeters}
              onChange={(e) => setGfForm({ ...gfForm, radiusMeters: e.target.value })}
              className="px-3 py-1.5 border rounded text-sm"
            />
            {editingGfId ? (
              <label className="flex items-center gap-2 px-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={gfForm.isActive}
                  onChange={(e) => setGfForm({ ...gfForm, isActive: e.target.checked })}
                />
                Active
              </label>
            ) : (
              <button type="submit" className="px-3 py-1.5 bg-rpc-navy text-white rounded text-sm">
                Add Geofence
              </button>
            )}
            {editingGfId && (
              <div className="col-span-2 flex gap-2">
                <button type="submit" className="flex-1 px-3 py-1.5 bg-rpc-navy text-white rounded text-sm">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={resetGfForm}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded text-sm hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
