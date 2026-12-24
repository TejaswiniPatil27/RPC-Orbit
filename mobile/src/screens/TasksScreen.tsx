import React, { useCallback, useState } from 'react';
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

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString() : 'No due date';

export const TasksScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<'my' | 'all'>('my');
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      const endpoint = activeTab === 'my' ? '/tasks/my' : '/tasks';
      const { data } = await api.get<TaskItem[]>(endpoint);
      setTasks(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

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

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={styles.headerTitle}>Tasks</Text>
      </View>

      {/* Top Tabs + Create Button */}
      <View style={styles.topBar}>
        <View style={styles.tabGroup}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'my' && styles.tabBtnActive]}
            onPress={() => setActiveTab('my')}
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
          style={styles.createBtn}
          onPress={() => navigation.navigate('CreateEditTask', {})}
        >
          <Text style={styles.createBtnText}>+ New Task</Text>
        </TouchableOpacity>
      </View>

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
                {activeTab === 'my' ? 'No tasks assigned to you.' : 'No tasks found.'}
              </Text>
            </View>
          ) : (
            tasks.map((task) => {
              const statusStyle = STATUS_COLORS[task.status] || STATUS_COLORS.NOT_STARTED;
              const priorityStyle = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.MEDIUM;
              const isCreator = user?.id === task.createdById;

              return (
                <TouchableOpacity
                  key={task.id}
                  activeOpacity={0.85}
                  style={styles.card}
                  onPress={() => navigation.navigate('TaskDetails', { taskId: task.id })}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.taskIdPill}>
                      <Text style={styles.taskIdText}>{task.taskNumber}</Text>
                    </View>
                    <View style={styles.badgesRow}>
                      <View style={[styles.badge, { backgroundColor: priorityStyle.bg }]}>
                        <Text style={[styles.badgeText, { color: priorityStyle.text }]}>
                          {PRIORITY_LABELS[task.priority] || task.priority}
                        </Text>
                      </View>
                      <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
                        <Text style={[styles.badgeText, { color: statusStyle.text }]}>
                          {STATUS_LABELS[task.status] || task.status}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <Text style={styles.title} numberOfLines={1}>
                    {task.title}
                  </Text>
                  <Text style={styles.description} numberOfLines={2}>
                    {task.description || 'No description provided.'}
                  </Text>

                  <View style={styles.metaBox}>
                    <Text style={styles.metaText}>
                      <Text style={styles.metaLabel}>Assigned To: </Text>
                      {task.assignee?.fullName || 'Unassigned'}
                    </Text>
                    <Text style={styles.metaText}>
                      <Text style={styles.metaLabel}>Assigned By: </Text>
                      {task.createdBy?.fullName || '-'}
                    </Text>
                  </View>

                  <View style={styles.cardFooter}>
                    <Text style={styles.dueText}>Due: {formatDate(task.dueDate)}</Text>
                    {isCreator && (
                      <TouchableOpacity
                        style={styles.editBtn}
                        onPress={() => navigation.navigate('CreateEditTask', { task })}
                      >
                        <Text style={styles.editBtnText}>Edit</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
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
  createBtn: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  createBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 16, gap: 12 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: { color: '#64748B', fontSize: 14 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  taskIdPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  taskIdText: { fontSize: 12, fontWeight: '700', color: '#0B3B75' },
  badgesRow: { flexDirection: 'row', gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  description: { fontSize: 13, color: '#475569', marginBottom: 10 },
  metaBox: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
    gap: 3,
    marginBottom: 10,
  },
  metaText: { fontSize: 12, color: '#1E293B', fontWeight: '500' },
  metaLabel: { color: '#64748B', fontWeight: '400' },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dueText: { fontSize: 12, color: '#475569', fontWeight: '600' },
  editBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
  },
  editBtnText: { color: '#0B3B75', fontSize: 12, fontWeight: '700' },
});
