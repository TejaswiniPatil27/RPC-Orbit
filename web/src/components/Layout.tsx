import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Mail,
  Clock,
  CalendarDays,
  CheckSquare,
  FileText,
  BarChart3,
  Settings,
  ShieldAlert,
  LogOut,
  HelpCircle,
  Megaphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', label: "Today's Dashboard", icon: LayoutDashboard },
  { to: '/employees', label: 'Employee Master', icon: Users },
  { to: '/role-emails', label: 'Role Emails', icon: Mail },
  { to: '/attendance', label: 'Attendance & Geofence', icon: Clock },
  { to: '/leaves', label: 'Leaves & Holidays', icon: CalendarDays },
  { to: '/tasks', label: 'Task Board', icon: CheckSquare },
  { to: '/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/queries', label: 'Queries', icon: HelpCircle },
  { to: '/documents', label: 'Document Vault', icon: FileText },
  { to: '/reports', label: 'Reports & Export', icon: BarChart3 },
  { to: '/settings', label: 'Settings & Weekly Offs', icon: Settings },
  { to: '/audit-logs', label: 'Audit Logs', icon: ShieldAlert },
];

export const Layout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-200 flex items-center gap-3">
          <img src="/RPCLogo.jpg" alt="RPC Orbit" className="w-10 h-10 rounded-lg object-contain" />
          <div>
            <h1 className="font-bold text-rpc-navy text-lg leading-tight">RPC Orbit</h1>
            <p className="text-xs text-slate-500">HRMS Admin Panel</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-rpc-navy text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="mb-3">
            <p className="text-sm font-semibold text-slate-800">{user?.fullName}</p>
            <p className="text-xs text-slate-500">
              {user?.employeeCode} • {user?.role}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
};
