import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Edit2,
  History,
  Plus,
  User,
  UserCheck,
  X,
  CheckCircle2,
  Clock,
  Circle,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

type TaskPriority = 'HIGH' | 'MEDIUM' | 'LOW';
type TaskStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

interface EmployeeSummary {
  id: string;
  employeeCode: string;
  fullName: string;
  department?: { id: string; name: string } | null;
  designation?: { id: string; name: string } | null;
}

interface ProgressHistoryItem {
  id: string;
  status: TaskStatus;
  progressUpdate: string | null;
  createdAt: string;
  updatedBy: { id: string; employeeCode: string; fullName: string };
}

interface TaskItem {
  id: string;
  taskNumber: string;
  title: string;
  description: string | null;
  instructions: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  completionDate: string | null;
  createdAt: string;
  createdById: string;
  assigneeId: string | null;
  assignee?: { id: string; employeeCode: string; fullName: string } | null;
  createdBy?: { id: string; employeeCode: string; fullName: string } | null;
  progressHistory?: ProgressHistoryItem[];
}

const STATUS_OPTIONS: { value: TaskStatus; label: string; badge: string; tile: string; icon: React.ReactNode }[] = [
  {
    value: 'NOT_STARTED',
    label: 'Not Started',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    tile: 'border-slate-400 bg-slate-50 text-slate-800',
    icon: <Circle className="w-4 h-4" />,
  },
  {
    value: 'IN_PROGRESS',
    label: 'In Progress',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    tile: 'border-blue-600 bg-blue-50 text-blue-800',
    icon: <Clock className="w-4 h-4" />,
  },
  {
    value: 'COMPLETED',
    label: 'Completed',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    tile: 'border-emerald-600 bg-emerald-50 text-emerald-800',
    icon: <CheckCircle2 className="w-4 h-4" />,
  },
  {
    value: 'CANCELLED',
    label: 'Cancelled',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    tile: 'border-rose-600 bg-rose-50 text-rose-800',
    icon: <XCircle className="w-4 h-4" />,
  },
];

const PRIORITY_META: Record<TaskPriority, { label: string; badge: string }> = {
  HIGH: { label: 'High', badge: 'bg-red-50 text-red-700 border-red-200' },
  MEDIUM: { label: 'Medium', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  LOW: { label: 'Low', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

const getStatusMeta = (status: TaskStatus) =>
  STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0];

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString() : 'No due date';

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

interface TaskSummaryResponse {
  date: string;
  scope: 'my' | 'all';
  counts: {
    notStarted: number;
    inProgress: number;
    completed: number;
    cancelled: number;
  };
  todayProgress: {
    total: number;
    completed: number;
    percentage: number;
  };
  todayTasks: TaskItem[];
}

type DueDatePresetFilter = 'ALL' | 'TODAY' | 'OVERDUE' | 'UPCOMING' | 'NO_DUE_DATE' | 'CUSTOM';

const getLocalDateString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const TasksPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [summary, setSummary] = useState<TaskSummaryResponse | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');
  const [dueDatePreset, setDueDatePreset] = useState<DueDatePresetFilter>('ALL');
  const [dueDateFrom, setDueDateFrom] = useState('');
  const [dueDateTo, setDueDateTo] = useState('');
  const [createdByFilter, setCreatedByFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [employees, setEmployees] = useState<EmployeeSummary[]>([]);
  const [loading, setLoading] = useState(true);

  // Create / Edit modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM' as TaskPriority,
    assigneeId: '',
    dueDate: '',
    instructions: '',
  });

  // Details & History modal state
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyItems, setHistoryItems] = useState<ProgressHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Update Progress state
  const [progressStatus, setProgressStatus] = useState<TaskStatus>('NOT_STARTED');
  const [progressText, setProgressText] = useState('');
  const [updatingProgress, setUpdatingProgress] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = activeTab === 'my' ? '/tasks/my' : '/tasks';
      const tzOffsetMinutes = new Date().getTimezoneOffset();
      const taskParams: Record<string, string | number> = { tzOffsetMinutes };

      if (priorityFilter !== 'ALL') taskParams.priority = priorityFilter;
      if (statusFilter !== 'ALL') taskParams.status = statusFilter;
      if (createdByFilter) taskParams.createdById = createdByFilter;
      if (activeTab === 'all' && assigneeFilter) taskParams.assigneeId = assigneeFilter;

      if (dueDatePreset !== 'ALL' && dueDatePreset !== 'CUSTOM') {
        taskParams.dueDatePreset = dueDatePreset;
      } else if (dueDatePreset === 'CUSTOM') {
        if (dueDateFrom) taskParams.dueDateFrom = dueDateFrom;
        if (dueDateTo) taskParams.dueDateTo = dueDateTo;
      }

      const [tasksRes, summaryRes] = await Promise.all([
        api.get<TaskItem[]>(endpoint, { params: taskParams }),
        api.get<TaskSummaryResponse>('/tasks/summary', {
          params: {
            scope: activeTab,
            date: getLocalDateString(),
            tzOffsetMinutes,
          },
        }),
      ]);
      setTasks(tasksRes.data);
      setSummary(summaryRes.data);
    } finally {
      setLoading(false);
    }
  }, [
    activeTab,
    priorityFilter,
    statusFilter,
    dueDatePreset,
    dueDateFrom,
    dueDateTo,
    createdByFilter,
    assigneeFilter,
  ]);

  useEffect(() => {
    loadTasks().catch(console.error);
  }, [loadTasks]);

  useEffect(() => {
    api
      .get<EmployeeSummary[]>('/tasks/assignees')
      .then((res) => setEmployees(res.data))
      .catch(console.error);
  }, []);

  const openCreateModal = () => {
    setEditingTask(null);
    setForm({
      title: '',
      description: '',
      priority: 'MEDIUM',
      assigneeId: '',
      dueDate: '',
      instructions: '',
    });
    setShowFormModal(true);
  };

  const openEditModal = (task: TaskItem) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      assigneeId: task.assigneeId || '',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      instructions: task.instructions || '',
    });
    setShowFormModal(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSavingForm(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || undefined,
        priority: form.priority,
        assigneeId: form.assigneeId || undefined,
        dueDate: form.dueDate || undefined,
        instructions: form.instructions.trim() || undefined,
      };

      if (editingTask) {
        const { data } = await api.patch<TaskItem>(`/tasks/${editingTask.id}`, payload);
        if (selectedTask?.id === editingTask.id) {
          setSelectedTask((prev) => (prev ? { ...prev, ...data } : data));
        }
      } else {
        await api.post('/tasks', payload);
      }

      setShowFormModal(false);
      setEditingTask(null);
      await loadTasks();
    } finally {
      setSavingForm(false);
    }
  };

  const openTaskDetails = async (task: TaskItem) => {
    setSelectedTask(task);
    setProgressStatus(task.status);
    setProgressText('');
    try {
      const { data } = await api.get<TaskItem>(`/tasks/${task.id}`);
      setSelectedTask(data);
      setProgressStatus(data.status);
    } catch (err) {
      console.error(err);
    }
  };

  const openHistory = async (taskId: string) => {
    setShowHistoryModal(true);
    setLoadingHistory(true);
    try {
      const { data } = await api.get<ProgressHistoryItem[]>(`/tasks/${taskId}/history`);
      setHistoryItems(data);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleUpdateProgress = async () => {
    if (!selectedTask) return;
    setUpdatingProgress(true);
    try {
      const { data } = await api.post<TaskItem>(`/tasks/${selectedTask.id}/progress`, {
        status: progressStatus,
        progressUpdate: progressText.trim() || undefined,
      });
      setSelectedTask(data);
      setProgressText('');
      await loadTasks();
    } finally {
      setUpdatingProgress(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Tasks</h2>
          <p className="text-sm text-slate-500">Create, assign, and track task progress across the company</p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-rpc-navy text-white rounded-lg text-sm font-medium hover:opacity-95"
        >
          <Plus className="w-4 h-4" /> Create Task
        </button>
      </div>

      {/* Today's Progress & Status Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-gradient-to-br from-blue-700 to-rpc-navy rounded-2xl p-5 text-white shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
              Today&apos;s Progress
            </p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-3xl font-extrabold">
                {summary?.todayProgress.percentage ?? 0}%
              </span>
              <span className="text-xs text-blue-100">
                {summary?.todayProgress.completed ?? 0} of {summary?.todayProgress.total ?? 0} today&apos;s tasks completed
              </span>
            </div>
          </div>
          <div className="mt-4 h-2 w-full rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${summary?.todayProgress.percentage ?? 0}%` }}
            />
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                key: 'NOT_STARTED' as TaskStatus,
                label: 'NotStarted',
                count: summary?.counts.notStarted ?? 0,
                iconBg: 'bg-blue-50 text-blue-600',
                icon: <Circle className="w-5 h-5" />,
              },
              {
                key: 'IN_PROGRESS' as TaskStatus,
                label: 'InProgress',
                count: summary?.counts.inProgress ?? 0,
                iconBg: 'bg-amber-50 text-amber-600',
                icon: <Clock className="w-5 h-5" />,
              },
              {
                key: 'COMPLETED' as TaskStatus,
                label: 'Completed',
                count: summary?.counts.completed ?? 0,
                iconBg: 'bg-emerald-50 text-emerald-600',
                icon: <CheckCircle2 className="w-5 h-5" />,
              },
            ]
          ).map((card) => {
            const active = statusFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setStatusFilter((prev) => (prev === card.key ? 'ALL' : card.key))}
                className={`bg-white rounded-2xl border p-4 text-left transition flex items-center gap-3 hover:shadow-sm ${
                  active
                    ? 'border-rpc-navy ring-2 ring-rpc-navy/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-xl font-bold text-slate-900 leading-tight">{card.count}</div>
                  <div className="text-xs font-medium text-slate-500 truncate">{card.label}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* My Task / All Task Tabs + Today's Task Quick Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200">
          <button
            onClick={() => {
              setActiveTab('my');
              setAssigneeFilter('');
            }}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
              activeTab === 'my' ? 'bg-white text-rpc-navy shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Task
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${
              activeTab === 'all' ? 'bg-white text-rpc-navy shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Task
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDueDatePreset((prev) => (prev === 'TODAY' ? 'ALL' : 'TODAY'))}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              dueDatePreset === 'TODAY'
                ? 'bg-blue-50 text-blue-700 border-blue-300'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Today&apos;s Task ({summary?.todayTasks.length ?? 0})
          </button>
          {(priorityFilter !== 'ALL' ||
            statusFilter !== 'ALL' ||
            dueDatePreset !== 'ALL' ||
            createdByFilter !== '' ||
            (activeTab === 'all' && assigneeFilter !== '')) && (
            <button
              type="button"
              onClick={() => {
                setPriorityFilter('ALL');
                setStatusFilter('ALL');
                setDueDatePreset('ALL');
                setDueDateFrom('');
                setDueDateTo('');
                setCreatedByFilter('');
                setAssigneeFilter('');
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Priority
            </label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'ALL')}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-rpc-navy focus:outline-none"
            >
              <option value="ALL">All Priorities</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Task Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as TaskStatus | 'ALL')}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-rpc-navy focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Due Date
            </label>
            <select
              value={dueDatePreset}
              onChange={(e) => {
                const val = e.target.value as DueDatePresetFilter;
                setDueDatePreset(val);
                if (val !== 'CUSTOM') {
                  setDueDateFrom('');
                  setDueDateTo('');
                }
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-rpc-navy focus:outline-none"
            >
              <option value="ALL">All Due Dates</option>
              <option value="TODAY">Today</option>
              <option value="OVERDUE">Overdue</option>
              <option value="UPCOMING">Upcoming (7 Days)</option>
              <option value="NO_DUE_DATE">No Due Date</option>
              <option value="CUSTOM">Custom Range</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Assigned By
            </label>
            <select
              value={createdByFilter}
              onChange={(e) => setCreatedByFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-rpc-navy focus:outline-none"
            >
              <option value="">All Creators</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.fullName} ({emp.employeeCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Assigned To
            </label>
            <select
              value={activeTab === 'my' ? user?.id || '' : assigneeFilter}
              disabled={activeTab === 'my'}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-rpc-navy focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
            >
              {activeTab === 'my' ? (
                <option value={user?.id || ''}>{user?.fullName || 'Me'} (My Task)</option>
              ) : (
                <>
                  <option value="">All Assignees</option>
                  <option value="UNASSIGNED">Unassigned</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.employeeCode})
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>
        </div>

        {dueDatePreset === 'CUSTOM' && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">From</label>
              <input
                type="date"
                value={dueDateFrom}
                onChange={(e) => setDueDateFrom(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700 focus:border-rpc-navy focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-600">To</label>
              <input
                type="date"
                value={dueDateTo}
                onChange={(e) => setDueDateTo(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm text-slate-700 focus:border-rpc-navy focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Task Cards Grid */}
      {(() => {
        const hasActiveFilter =
          priorityFilter !== 'ALL' ||
          statusFilter !== 'ALL' ||
          dueDatePreset !== 'ALL' ||
          createdByFilter !== '' ||
          (activeTab === 'all' && assigneeFilter !== '');

        if (loading) {
          return (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Loading tasks...
            </div>
          );
        }
        if (tasks.length === 0) {
          return (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              {hasActiveFilter
                ? 'No tasks match the selected filters.'
                : activeTab === 'my'
                ? 'No tasks assigned to you yet.'
                : 'No tasks created yet.'}
            </div>
          );
        }

        return (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {tasks.map((task) => {
            const statusMeta = getStatusMeta(task.status);
            const priorityMeta = PRIORITY_META[task.priority] || PRIORITY_META.MEDIUM;
            const isCreator = user?.id === task.createdById;

            return (
              <div
                key={task.id}
                onClick={() => openTaskDetails(task)}
                className="bg-white rounded-xl border border-slate-200 p-5 hover:border-rpc-navy/40 hover:shadow-sm transition cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-rpc-navy bg-blue-50 px-2.5 py-1 rounded-md">
                      {task.taskNumber}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-md text-xs font-medium border ${priorityMeta.badge}`}>
                        {priorityMeta.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-xs font-medium border ${statusMeta.badge}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 line-clamp-1">{task.title}</h3>
                    <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                      {task.description || 'No description provided.'}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-slate-400">Assigned To:</span>
                      <span className="font-medium text-slate-800">{task.assignee?.fullName || 'Unassigned'}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-slate-400">Assigned By:</span>
                      <span className="font-medium text-slate-800">{task.createdBy?.fullName || '-'}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Due: <span className="font-medium text-slate-700">{formatDate(task.dueDate)}</span>
                    </span>
                    {isCreator && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(task);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-rpc-navy bg-blue-50 hover:bg-blue-100"
                      >
                        <Edit2 className="w-3 h-3" /> Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        );
      })()}

      {/* Create / Edit Task Modal */}
      {showFormModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveTask}
            className="bg-white rounded-xl p-4 sm:p-6 w-full max-w-lg space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingTask ? `Edit Task (${editingTask.taskNumber})` : 'Create Task'}
              </h3>
              <button type="button" onClick={() => setShowFormModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title *</label>
                <input
                  required
                  placeholder="Enter task title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Enter task description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assignee (Employee List)</label>
                <select
                  value={form.assigneeId}
                  onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">Select Employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.employeeCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Instructions (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Any special instructions..."
                  value={form.instructions}
                  onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="px-4 py-2 text-sm bg-rpc-navy text-white rounded-lg font-medium disabled:opacity-60"
              >
                {savingForm ? 'Saving...' : 'Save Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Task Details Modal */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-40">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
            {/* Top Navigation Bar */}
            <div className="sticky top-0 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-2 z-10">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold text-rpc-navy bg-blue-50 px-2.5 py-1 rounded-md">
                  {selectedTask.taskNumber}
                </span>
                <span className={`px-2 py-0.5 rounded-md text-xs font-medium border ${getStatusMeta(selectedTask.status).badge}`}>
                  {getStatusMeta(selectedTask.status).label}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {user?.id === selectedTask.createdById && (
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedTask)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-rpc-navy hover:bg-blue-100"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit Task
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openHistory(selectedTask.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
                >
                  <History className="w-3.5 h-3.5" /> History
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTask(null)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
              {/* All Task Details */}
              <div className="space-y-4">
                <h3 className="text-xl font-bold text-slate-900">{selectedTask.title}</h3>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">
                  {selectedTask.description || 'No description provided.'}
                </p>

                {selectedTask.instructions && (
                  <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3.5">
                    <p className="text-xs font-semibold text-amber-900 mb-1">Instructions</p>
                    <p className="text-sm text-amber-800 whitespace-pre-wrap">{selectedTask.instructions}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 bg-slate-50 rounded-lg p-3.5 sm:p-4 border border-slate-200 text-sm">
                  <div>
                    <p className="text-xs text-slate-500">Priority</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {PRIORITY_META[selectedTask.priority]?.label || selectedTask.priority}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Assigned To</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {selectedTask.assignee?.fullName || 'Unassigned'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Assigned By</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {selectedTask.createdBy?.fullName || '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Due Date</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{formatDate(selectedTask.dueDate)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Created On</p>
                    <p className="font-semibold text-slate-900 mt-0.5">{formatDate(selectedTask.createdAt)}</p>
                  </div>
                  {selectedTask.completionDate && (
                    <div>
                      <p className="text-xs text-slate-500">Completed On</p>
                      <p className="font-semibold text-emerald-700 mt-0.5">
                        {formatDate(selectedTask.completionDate)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Update Progress Section */}
              <div className="border-t border-slate-200 pt-5 space-y-4">
                <h4 className="text-sm font-bold text-slate-900">Update Progress</h4>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-2">Select Progress Status</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {STATUS_OPTIONS.map((opt) => {
                      const active = progressStatus === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setProgressStatus(opt.value)}
                          className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border text-xs font-semibold transition ${
                            active
                              ? `${opt.tile} ring-2 ring-offset-1 ring-rpc-navy/30`
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {opt.icon}
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Progress Update (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Write your progress update..."
                    value={progressText}
                    onChange={(e) => setProgressText(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={updatingProgress}
                    onClick={handleUpdateProgress}
                    className="px-5 py-2 bg-rpc-navy text-white rounded-lg text-sm font-semibold hover:opacity-95 disabled:opacity-60"
                  >
                    {updatingProgress ? 'Updating...' : 'Update'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col shadow-xl">
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Progress History {selectedTask ? `(${selectedTask.taskNumber})` : ''}
              </h3>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3">
              {loadingHistory ? (
                <p className="text-sm text-slate-500 text-center py-6">Loading history...</p>
              ) : historyItems.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">No progress updates yet.</p>
              ) : (
                historyItems.map((item) => {
                  const meta = getStatusMeta(item.status);
                  return (
                    <div key={item.id} className="border border-slate-200 rounded-lg p-3.5 space-y-1.5 bg-slate-50/60">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${meta.badge}`}>
                          {meta.label}
                        </span>
                        <span className="text-xs text-slate-500">{formatDateTime(item.createdAt)}</span>
                      </div>
                      <p className="text-sm text-slate-800">
                        {item.progressUpdate || <span className="italic text-slate-400">Status updated without note</span>}
                      </p>
                      <p className="text-xs text-slate-500">
                        Updated by: <span className="font-semibold text-slate-700">{item.updatedBy.fullName}</span>
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
