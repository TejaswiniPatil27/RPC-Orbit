import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import {
  DEFAULT_TASK_FILTERS,
  EmployeeOption,
  TaskFilterModal,
  TaskFilters,
} from '../components/TaskFilterModal';
import { useAuth } from '../context/AuthContext';

export type TaskPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type TaskStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface TaskItem {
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
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const STATUS_COLORS: Record<TaskStatus, { bg: string; text: string }> = {
  NOT_STARTED: { bg: '#F1F5F9', text: '#475569' },
  IN_PROGRESS: { bg: '#DBEAFE', text: '#1D4ED8' },
  COMPLETED: { bg: '#D1FAE5', text: '#047857' },
  CANCELLED: { bg: '#FFE4E6', text: '#BE123C' },
};

export const STATUS_DOT_COLORS: Record<TaskStatus, string> = {
  NOT_STARTED: '#64748B',
  IN_PROGRESS: '#2563EB',
  COMPLETED: '#16A34A',
  CANCELLED: '#E11D48',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
};

export const PRIORITY_COLORS: Record<TaskPriority, { bg: string; text: string }> = {
  HIGH: { bg: '#FEE2E2', text: '#B91C1C' },
  MEDIUM: { bg: '#FEF3C7', text: '#B45309' },
  LOW: { bg: '#DCFCE7', text: '#15803D' },
};

export const PRIORITY_ACCENT_COLORS: Record<TaskPriority, string> = {
  HIGH: '#DC2626',
  MEDIUM: '#D97706',
  LOW: '#16A34A',
};

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'No due date';

const getInitials = (name?: string | null) => {
  if (!name?.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const CalendarMiniIcon: React.FC<{ color: string }> = ({ color }) => (
  <View style={miniIconStyles.calBox}>
    <View style={[miniIconStyles.calPin, { left: 2.5, backgroundColor: color }]} />
    <View style={[miniIconStyles.calPin, { right: 2.5, backgroundColor: color }]} />
    <View style={[miniIconStyles.calBody, { borderColor: color }]}>
      <View style={[miniIconStyles.calHeader, { borderBottomColor: color }]} />
    </View>
  </View>
);

const ChevronRightIcon: React.FC<{ color: string }> = ({ color }) => (
  <View style={[miniIconStyles.chevron, { borderColor: color }]} />
);

export const TasksScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_TASK_FILTERS);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    api
      .get<EmployeeOption[]>('/tasks/assignees')
      .then((res) => setEmployees(res.data))
      .catch(console.error);
  }, []);

  const loadTasks = useCallback(async () => {
    try {
      const endpoint = activeTab === 'my' ? '/tasks/my' : '/tasks';
      const params: Record<string, string | number> = {
        tzOffsetMinutes: new Date().getTimezoneOffset(),
      };
      if (filters.priority !== 'ALL') params.priority = filters.priority;
      if (filters.status !== 'ALL') params.status = filters.status;
      if (filters.createdById) params.createdById = filters.createdById;
      if (activeTab === 'all' && filters.assigneeId) params.assigneeId = filters.assigneeId;

      if (filters.dueDatePreset !== 'ALL' && filters.dueDatePreset !== 'CUSTOM') {
        params.dueDatePreset = filters.dueDatePreset;
      } else if (filters.dueDatePreset === 'CUSTOM') {
        if (filters.dueDateFrom) params.dueDateFrom = filters.dueDateFrom;
        if (filters.dueDateTo) params.dueDateTo = filters.dueDateTo;
      }

      const { data } = await api.get<TaskItem[]>(endpoint, { params });
      setTasks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab, filters]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadTasks();
    }, [loadTasks]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadTasks();
  };

  const activeFilterCount =
    (filters.priority !== 'ALL' ? 1 : 0) +
    (filters.status !== 'ALL' ? 1 : 0) +
    (filters.dueDatePreset !== 'ALL' ? 1 : 0) +
    (filters.createdById ? 1 : 0) +
    (activeTab === 'all' && filters.assigneeId ? 1 : 0);

  const getEmployeeName = (id: string) => {
    if (id === 'UNASSIGNED') return 'Unassigned';
    return employees.find((e) => e.id === id)?.fullName || 'Employee';
  };

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (filters.priority !== 'ALL') {
    activeChips.push({
      key: 'priority',
      label: `Priority: ${PRIORITY_LABELS[filters.priority]}`,
      onRemove: () => setFilters((prev) => ({ ...prev, priority: 'ALL' })),
    });
  }
  if (filters.status !== 'ALL') {
    activeChips.push({
      key: 'status',
      label: `Status: ${STATUS_LABELS[filters.status]}`,
      onRemove: () => setFilters((prev) => ({ ...prev, status: 'ALL' })),
    });
  }
  if (filters.dueDatePreset !== 'ALL') {
    const dueLabel =
      filters.dueDatePreset === 'CUSTOM'
        ? `Due: ${filters.dueDateFrom || '...'} to ${filters.dueDateTo || '...'}`
        : `Due: ${filters.dueDatePreset.replace(/_/g, ' ')}`;
    activeChips.push({
      key: 'dueDate',
      label: dueLabel,
      onRemove: () =>
        setFilters((prev) => ({ ...prev, dueDatePreset: 'ALL', dueDateFrom: '', dueDateTo: '' })),
    });
  }
  if (filters.createdById) {
    activeChips.push({
      key: 'createdBy',
      label: `By: ${getEmployeeName(filters.createdById)}`,
      onRemove: () => setFilters((prev) => ({ ...prev, createdById: '' })),
    });
  }
  if (activeTab === 'all' && filters.assigneeId) {
    activeChips.push({
      key: 'assignee',
      label: `To: ${getEmployeeName(filters.assigneeId)}`,
      onRemove: () => setFilters((prev) => ({ ...prev, assigneeId: '' })),
    });
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={styles.headerTitle}>Tasks</Text>
      </View>

      {/* Top Tabs + Filter Button */}
      <View style={styles.topBar}>
        <View style={styles.tabGroup}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'my' && styles.tabBtnActive]}
            onPress={() => {
              setActiveTab('my');
              setFilters((prev) => ({ ...prev, assigneeId: '' }));
            }}
          >
            <Text style={[styles.tabText, activeTab === 'my' && styles.tabTextActive]}>My Task</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'all' && styles.tabBtnActive]}
            onPress={() => setActiveTab('all')}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.tabTextActive]}>All Task</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
          onPress={() => setShowFilterModal(true)}
        >
          <Text style={[styles.filterBtnText, activeFilterCount > 0 && styles.filterBtnTextActive]}>
            Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {activeChips.length > 0 && (
        <View style={styles.chipsBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {activeChips.map((chip) => (
              <TouchableOpacity key={chip.key} style={styles.activeChip} onPress={chip.onRemove}>
                <Text style={styles.activeChipText}>{chip.label} ×</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.clearAllChip}
              onPress={() => setFilters(DEFAULT_TASK_FILTERS)}
            >
              <Text style={styles.clearAllChipText}>Clear All</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0B3B75" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {tasks.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                {activeFilterCount > 0
                  ? 'No tasks match the selected filters.'
                  : activeTab === 'my'
                  ? 'No tasks assigned to you.'
                  : 'No tasks found.'}
              </Text>
            </View>
          ) : (
            tasks.map((task) => {
              const statusStyle = STATUS_COLORS[task.status] || STATUS_COLORS.NOT_STARTED;
              const statusDotColor = STATUS_DOT_COLORS[task.status] || STATUS_DOT_COLORS.NOT_STARTED;
              const priorityStyle = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.MEDIUM;
              const accentColor = PRIORITY_ACCENT_COLORS[task.priority] || PRIORITY_ACCENT_COLORS.MEDIUM;
              const isCreator = user?.id === task.createdById;

              return (
                <TouchableOpacity
                  key={task.id}
                  activeOpacity={0.85}
                  style={[styles.card, { borderLeftColor: accentColor }]}
                  onPress={() => navigation.navigate('TaskDetails', { taskId: task.id })}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.headerLeft}>
                      <View style={styles.taskIdPill}>
                        <Text style={styles.taskIdText}>{task.taskNumber}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                        <View style={[styles.statusDot, { backgroundColor: statusDotColor }]} />
                        <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>
                          {STATUS_LABELS[task.status] || task.status}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.priorityBadge, { backgroundColor: priorityStyle.bg }]}>
                      <Text style={[styles.priorityBadgeText, { color: priorityStyle.text }]}>
                        {PRIORITY_LABELS[task.priority] || task.priority}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.title} numberOfLines={2}>
                    {task.title}
                  </Text>

                  <View style={styles.assigneeRow}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {getInitials(task.assignee?.fullName)}
                      </Text>
                    </View>
                    <View style={styles.assigneeInfo}>
                      <Text style={styles.assigneeName} numberOfLines={1}>
                        {task.assignee?.fullName || 'Unassigned'}
                      </Text>
                      <Text style={styles.assignedBy} numberOfLines={1}>
                        Assigned by {task.createdBy?.fullName || '-'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.cardFooter}>
                    <View style={styles.duePill}>
                      <CalendarMiniIcon color="#64748B" />
                      <Text style={styles.dueText}>
                        {task.dueDate ? `Due ${formatDate(task.dueDate)}` : 'No due date'}
                      </Text>
                    </View>

                    <View style={styles.footerRight}>
                      {isCreator && (
                        <TouchableOpacity
                          style={styles.editBtn}
                          onPress={() => navigation.navigate('CreateEditTask', { task })}
                        >
                          <Text style={styles.editBtnIcon}>✎</Text>
                          <Text style={styles.editBtnText}>Edit</Text>
                        </TouchableOpacity>
                      )}
                      <ChevronRightIcon color="#475569" />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Floating New Task Button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="New Task"
        onPress={() => navigation.navigate('CreateEditTask', {})}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <TaskFilterModal
        visible={showFilterModal}
        activeTab={activeTab}
        filters={filters}
        employees={employees}
        onApply={setFilters}
        onClose={() => setShowFilterModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  header: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabGroup: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 3,
  },
  tabBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 6 },
  tabBtnActive: { backgroundColor: '#FFFFFF' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  tabTextActive: { color: '#0B3B75' },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  filterBtnActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#0B3B75',
  },
  filterBtnText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  filterBtnTextActive: { color: '#0B3B75' },
  chipsBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 8,
  },
  chipsRow: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  activeChip: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  activeChipText: { fontSize: 12, fontWeight: '600', color: '#1E40AF' },
  clearAllChip: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  clearAllChipText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 16, paddingBottom: 92, gap: 12 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: { color: '#64748B', fontSize: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderLeftWidth: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  taskIdPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  taskIdText: { fontSize: 12, fontWeight: '700', color: '#1E293B', letterSpacing: 0.4 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusBadgeText: { fontSize: 12, fontWeight: '700' },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  priorityBadgeText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 17, fontWeight: '700', color: '#0F172A', marginBottom: 14 },
  assigneeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7E22CE',
  },
  assigneeInfo: {
    flex: 1,
  },
  assigneeName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  assignedBy: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  duePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  dueText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#3B5BDB',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  editBtnIcon: { color: '#3B5BDB', fontSize: 13, lineHeight: 15 },
  editBtnText: { color: '#3B5BDB', fontSize: 12, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0B3B75',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 32,
    fontWeight: '500',
  },
});

const miniIconStyles = StyleSheet.create({
  calBox: {
    width: 14,
    height: 14,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  calPin: {
    position: 'absolute',
    top: 1,
    width: 1.5,
    height: 3,
    borderRadius: 1,
  },
  calBody: {
    width: 12,
    height: 10.5,
    borderWidth: 1.3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  calHeader: {
    height: 3,
    borderBottomWidth: 1.2,
  },
  chevron: {
    width: 8,
    height: 8,
    borderTopWidth: 1.8,
    borderRightWidth: 1.8,
    transform: [{ rotate: '45deg' }],
    marginRight: 2,
  },
});
