import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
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

const SearchIcon: React.FC<{ color?: string }> = ({ color = '#64748B' }) => (
  <View style={miniIconStyles.searchWrap}>
    <View style={[miniIconStyles.searchCircle, { borderColor: color }]} />
    <View style={[miniIconStyles.searchHandle, { backgroundColor: color }]} />
  </View>
);

const FilterSlidersIcon: React.FC<{ color?: string }> = ({ color = '#334155' }) => (
  <View style={miniIconStyles.slidersWrap}>
    <View style={miniIconStyles.sliderRow}>
      <View style={[miniIconStyles.sliderLine, { backgroundColor: color }]} />
      <View style={[miniIconStyles.sliderKnob, { borderColor: color, left: 3 }]} />
    </View>
    <View style={miniIconStyles.sliderRow}>
      <View style={[miniIconStyles.sliderLine, { backgroundColor: color }]} />
      <View style={[miniIconStyles.sliderKnob, { borderColor: color, right: 3 }]} />
    </View>
    <View style={miniIconStyles.sliderRow}>
      <View style={[miniIconStyles.sliderLine, { backgroundColor: color }]} />
      <View style={[miniIconStyles.sliderKnob, { borderColor: color, left: 6 }]} />
    </View>
  </View>
);

const STATUS_PILLS: { value: 'ALL' | TaskStatus; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'NOT_STARTED', label: 'Not Started' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const TasksScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [filters, setFilters] = useState<TaskFilters>(DEFAULT_TASK_FILTERS);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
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

  const visibleTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter((t) => {
      const titleMatch = t.title.toLowerCase().includes(q);
      const numberMatch = t.taskNumber.toLowerCase().includes(q);
      const assigneeMatch = (t.assignee?.fullName || '').toLowerCase().includes(q);
      const creatorMatch = (t.createdBy?.fullName || '').toLowerCase().includes(q);
      return titleMatch || numberMatch || assigneeMatch || creatorMatch;
    });
  }, [tasks, searchQuery]);

  const statusCounts = useMemo(() => {
    const counts: Record<TaskStatus, number> = {
      NOT_STARTED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const t of tasks) {
      if (counts[t.status] !== undefined) counts[t.status] += 1;
    }
    return counts;
  }, [tasks]);

  const hasSearch = searchQuery.trim().length > 0;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Branded Header + Segmented Scope Switcher */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <View style={styles.headerBlob} />
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.headerTitle}>Tasks</Text>
            <Text style={styles.headerSubtitle}>
              {activeTab === 'my' ? 'Assigned to you' : 'All workspace tasks'}
            </Text>
          </View>
          <View style={styles.headerCountPill}>
            <Text style={styles.headerCountText}>
              {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            </Text>
          </View>
        </View>

        <View style={styles.tabGroup}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'my' && styles.tabBtnActive]}
            activeOpacity={0.85}
            onPress={() => {
              setActiveTab('my');
              setFilters((prev) => ({ ...prev, assigneeId: '' }));
            }}
          >
            <Text style={[styles.tabText, activeTab === 'my' && styles.tabTextActive]}>
              My Tasks
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'all' && styles.tabBtnActive]}
            activeOpacity={0.85}
            onPress={() => setActiveTab('all')}
          >
            <Text style={[styles.tabText, activeTab === 'all' && styles.tabTextActive]}>
              All Tasks
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search + Filter + Quick Status Bar */}
      <View style={styles.controlsSection}>
        <View style={styles.searchFilterRow}>
          <View style={styles.searchBox}>
            <SearchIcon color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search title, #ID, or person..."
              placeholderTextColor="#94A3B8"
              returnKeyType="search"
              autoCorrect={false}
            />
            {hasSearch && (
              <TouchableOpacity
                style={styles.searchClearBtn}
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.searchClearText}>×</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
            activeOpacity={0.8}
            onPress={() => setShowFilterModal(true)}
            accessibilityRole="button"
            accessibilityLabel="Filter tasks"
          >
            <FilterSlidersIcon color={activeFilterCount > 0 ? '#0B3B75' : '#334155'} />
            {activeFilterCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusPillsRow}
        >
          {STATUS_PILLS.map((pill) => {
            const isActive = filters.status === pill.value;
            const dotColor =
              pill.value === 'ALL' ? '#64748B' : STATUS_DOT_COLORS[pill.value];
            const showCount =
              pill.value === 'ALL'
                ? filters.status === 'ALL'
                : filters.status === 'ALL' || isActive;
            const pillCount =
              pill.value === 'ALL' ? tasks.length : statusCounts[pill.value];

            return (
              <TouchableOpacity
                key={pill.value}
                activeOpacity={0.8}
                style={[styles.statusPill, isActive && styles.statusPillActive]}
                onPress={() =>
                  setFilters((prev) => ({
                    ...prev,
                    status: prev.status === pill.value && pill.value !== 'ALL' ? 'ALL' : pill.value,
                  }))
                }
              >
                {pill.value !== 'ALL' && (
                  <View
                    style={[
                      styles.statusPillDot,
                      { backgroundColor: isActive ? '#FFFFFF' : dotColor },
                    ]}
                  />
                )}
                <Text style={[styles.statusPillText, isActive && styles.statusPillTextActive]}>
                  {pill.label}
                </Text>
                {showCount && (
                  <View style={[styles.statusPillCount, isActive && styles.statusPillCountActive]}>
                    <Text
                      style={[
                        styles.statusPillCountText,
                        isActive && styles.statusPillCountTextActive,
                      ]}
                    >
                      {pillCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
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
          <Text style={styles.loadingText}>Loading tasks...</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0B3B75']} />}
          keyboardShouldPersistTaps="handled"
        >
          {visibleTasks.length > 0 && (
            <View style={styles.listMetaRow}>
              <Text style={styles.listMetaText}>
                {hasSearch
                  ? `${visibleTasks.length} of ${tasks.length} tasks matching "${searchQuery.trim()}"`
                  : `Showing ${visibleTasks.length} ${visibleTasks.length === 1 ? 'task' : 'tasks'}`}
              </Text>
            </View>
          )}

          {visibleTasks.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Text style={styles.emptyIconGlyph}>{hasSearch || activeFilterCount > 0 ? '?' : '✓'}</Text>
              </View>
              <Text style={styles.emptyTitle}>
                {hasSearch
                  ? 'No matching tasks'
                  : activeFilterCount > 0
                  ? 'No tasks match filters'
                  : activeTab === 'my'
                  ? 'No tasks assigned to you'
                  : 'No tasks yet'}
              </Text>
              <Text style={styles.emptyText}>
                {hasSearch
                  ? 'Try a different keyword, task ID, or clear your search.'
                  : activeFilterCount > 0
                  ? 'Try adjusting or resetting your active filters.'
                  : 'Tap the + button below to create a new task.'}
              </Text>
              {(hasSearch || activeFilterCount > 0) && (
                <TouchableOpacity
                  style={styles.emptyActionBtn}
                  onPress={() => {
                    setSearchQuery('');
                    setFilters(DEFAULT_TASK_FILTERS);
                  }}
                >
                  <Text style={styles.emptyActionText}>Reset Search & Filters</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            visibleTasks.map((task) => {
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
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 16,
    paddingBottom: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  headerBlob: {
    position: 'absolute',
    right: -30,
    top: -20,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  headerSubtitle: { color: '#BFDBFE', fontSize: 12, fontWeight: '500', marginTop: 2 },
  headerCountPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  headerCountText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  tabGroup: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 12,
    padding: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: { fontSize: 13, fontWeight: '600', color: '#DBEAFE' },
  tabTextActive: { color: '#0B3B75', fontWeight: '700' },
  controlsSection: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingTop: 12,
    paddingBottom: 10,
  },
  searchFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    paddingVertical: 0,
  },
  searchClearBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchClearText: { fontSize: 14, fontWeight: '700', color: '#475569', lineHeight: 16 },
  filterBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  filterBtnActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#0B3B75',
  },
  filterBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#0B3B75',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  filterBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  statusPillsRow: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusPillActive: {
    backgroundColor: '#0B3B75',
    borderColor: '#0B3B75',
  },
  statusPillDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusPillText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  statusPillTextActive: { color: '#FFFFFF', fontWeight: '700' },
  statusPillCount: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  statusPillCountActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  statusPillCountText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  statusPillCountTextActive: { color: '#FFFFFF' },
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  listContent: { padding: 16, paddingBottom: 96, gap: 12 },
  listMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: -2,
  },
  listMetaText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 8,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyIconGlyph: { fontSize: 20, fontWeight: '700', color: '#0B3B75' },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  emptyText: { color: '#64748B', fontSize: 13, textAlign: 'center', lineHeight: 19 },
  emptyActionBtn: {
    marginTop: 14,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  emptyActionText: { color: '#0B3B75', fontSize: 13, fontWeight: '700' },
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
  searchWrap: {
    width: 16,
    height: 16,
    position: 'relative',
  },
  searchCircle: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 1.8,
    position: 'absolute',
    top: 1,
    left: 1,
  },
  searchHandle: {
    width: 5.5,
    height: 1.8,
    borderRadius: 1,
    position: 'absolute',
    bottom: 2,
    right: 1,
    transform: [{ rotate: '45deg' }],
  },
  slidersWrap: {
    width: 18,
    height: 16,
    justifyContent: 'space-between',
    paddingVertical: 1,
  },
  sliderRow: {
    height: 4,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderLine: {
    height: 1.6,
    borderRadius: 1,
    width: '100%',
  },
  sliderKnob: {
    position: 'absolute',
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
});
