import React, { useEffect, useState } from 'react';
import { MapPin, Check, X } from 'lucide-react';
import { api } from '../api/client';

export const AttendancePage: React.FC = () => {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [records, setRecords] = useState<any[]>([]);
  const [corrections, setCorrections] = useState<any[]>([]);
  const [geofences, setGeofences] = useState<any[]>([]);
  const [gfForm, setGfForm] = useState({ name: '', latitude: '', longitude: '', radiusMeters: '200' });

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

  const addGeofence = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/attendance/geofences', {
      name: gfForm.name,
      latitude: Number(gfForm.latitude),
      longitude: Number(gfForm.longitude),
      radiusMeters: Number(gfForm.radiusMeters),
    });
    setGfForm({ name: '', latitude: '', longitude: '', radiusMeters: '200' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Attendance &amp; Geofencing</h2>
          <p className="text-sm text-slate-500">Office Geofence, Live WFH GPS logs &amp; Daily Work Status</p>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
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
                <div key={c.id} className="p-3 border rounded-lg flex items-center justify-between">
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
              <li key={gf.id} className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="font-medium">{gf.name}</span>
                <span className="text-xs text-slate-500">
                  {gf.latitude}, {gf.longitude} ({gf.radiusMeters}m)
                </span>
              </li>
            ))}
          </ul>
          <form onSubmit={addGeofence} className="grid grid-cols-2 gap-2 pt-2">
            <input
              required
              placeholder="Location Name"
              value={gfForm.name}
              onChange={(e) => setGfForm({ ...gfForm, name: e.target.value })}
              className="col-span-2 px-3 py-1.5 border rounded text-sm"
            />
            <input
              required
              placeholder="Latitude"
              value={gfForm.latitude}
              onChange={(e) => setGfForm({ ...gfForm, latitude: e.target.value })}
              className="px-3 py-1.5 border rounded text-sm"
            />
            <input
              required
              placeholder="Longitude"
              value={gfForm.longitude}
              onChange={(e) => setGfForm({ ...gfForm, longitude: e.target.value })}
              className="px-3 py-1.5 border rounded text-sm"
            />
            <input
              required
              placeholder="Radius (m)"
              value={gfForm.radiusMeters}
              onChange={(e) => setGfForm({ ...gfForm, radiusMeters: e.target.value })}
              className="px-3 py-1.5 border rounded text-sm"
            />
            <button type="submit" className="px-3 py-1.5 bg-rpc-navy text-white rounded text-sm">
              Add Geofence
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
