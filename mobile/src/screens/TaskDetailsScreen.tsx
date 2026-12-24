import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  TaskItem,
  TaskStatus,
} from './TasksScreen';

interface HistoryItem {
  id: string;
  status: TaskStatus;
  progressUpdate: string | null;
  createdAt: string;
  updatedBy: { id: string; employeeCode: string; fullName: string };
}

const PROGRESS_TILES: { value: TaskStatus; label: string }[] = [
  { value: 'NOT_STARTED', label: 'Not Started' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export const TaskDetailsScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { taskId } = route.params;
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [task, setTask] = useState<TaskItem | null>(null);
  const [loading, setLoading] = useState(true);
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [selectedStatus, setSelectedStatus] = useState<TaskStatus>('NOT_STARTED');
  const [progressUpdate, setProgressUpdate] = useState('');
  const [updating, setUpdating] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadTask = useCallback(async () => {
    try {
      const { data } = await api.get<TaskItem>(`/tasks/${taskId}`);
      setTask(data);
      setSelectedStatus(data.status);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useFocusEffect(
    useCallback(() => {
      loadTask();
    }, [loadTask]),
  );

  const openHistory = useCallback(async () => {
    setShowHistory(true);
    setLoadingHistory(true);
    try {
      const { data } = await api.get<HistoryItem[]>(`/tasks/${taskId}/history`);
      setHistory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingHistory(false);
    }
  }, [taskId]);

  useLayoutEffect(() => {
    const isCreator = task && user?.id === task.createdById;
    navigation.setOptions({
      title: task?.taskNumber || 'Task Details',
      headerRight: () => (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {isCreator && (
            <TouchableOpacity
              style={styles.navBtn}
              onPress={() => navigation.navigate('CreateEditTask', { task })}
            >
              <Text style={styles.navBtnText}>Edit Task</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.navBtn} onPress={openHistory}>
            <Text style={styles.navBtnText}>History</Text>
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation, openHistory, task, user?.id]);

  const handleUpdateProgress = async () => {
    if (!task) return;
    setUpdating(true);
    try {
      const { data } = await api.post<TaskItem>(`/tasks/${task.id}/progress`, {
        status: selectedStatus,
        progressUpdate: progressUpdate.trim() || undefined,
      });
      setTask(data);
      setProgressUpdate('');
      Alert.alert('Updated', 'Task progress updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update progress.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading || !task) {
    return (
      <View style={styles.container}>
        <View style={[styles.topNav, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.topNavTitle}>Task Details</Text>
          <View style={{ width: 50 }} />
        </View>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0B3B75" />
        </View>
      </View>
    );
  }

  const statusColor = STATUS_COLORS[task.status] || STATUS_COLORS.NOT_STARTED;
  const isCreator = user?.id === task.createdById;

  return (
    <View style={styles.container}>
      {/* Top Navigation */}
      <View style={[styles.topNav, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topNavTitle} numberOfLines={1}>
          {task.taskNumber}
        </Text>
        <View style={styles.navActions}>
          {isCreator && (
            <TouchableOpacity
              style={styles.navBtn}
              onPress={() => navigation.navigate('CreateEditTask', { task })}
            >
              <Text style={styles.navBtnText}>Edit Task</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.navBtn} onPress={openHistory}>
            <Text style={styles.navBtnText}>History</Text>
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.container}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
      {/* Details Card */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.taskNumber}>{task.taskNumber}</Text>
          <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
            <Text style={[styles.statusBadgeText, { color: statusColor.text }]}>
              {STATUS_LABELS[task.status]}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>{task.title}</Text>
        <Text style={styles.description}>
          {task.description || 'No description provided.'}
        </Text>

        {task.instructions ? (
          <View style={styles.instructionsBox}>
            <Text style={styles.instructionsTitle}>Instructions</Text>
            <Text style={styles.instructionsText}>{task.instructions}</Text>
          </View>
        ) : null}

        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Priority</Text>
            <Text style={styles.detailValue}>{PRIORITY_LABELS[task.priority]}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Due Date</Text>
            <Text style={styles.detailValue}>
              {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Assigned To</Text>
            <Text style={styles.detailValue}>{task.assignee?.fullName || 'Unassigned'}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Assigned By</Text>
            <Text style={styles.detailValue}>{task.createdBy?.fullName || '-'}</Text>
          </View>
        </View>
      </View>

      {/* Update Progress Section */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Update Progress</Text>

        <Text style={styles.subLabel}>Select Progress Status</Text>
        <View style={styles.tilesGrid}>
          {PROGRESS_TILES.map((tile) => {
            const active = selectedStatus === tile.value;
            return (
              <TouchableOpacity
                key={tile.value}
                style={[styles.tile, active && styles.tileActive]}
                onPress={() => setSelectedStatus(tile.value)}
              >
                <Text style={[styles.tileText, active && styles.tileTextActive]}>
                  {tile.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.subLabel}>Progress Update (Optional)</Text>
        <TextInput
          style={styles.textArea}
          multiline
          numberOfLines={4}
          placeholder="Add progress update..."
          value={progressUpdate}
          onChangeText={setProgressUpdate}
          onFocus={() => {
            setTimeout(() => {
              scrollViewRef.current?.scrollToEnd({ animated: true });
            }, 150);
          }}
        />

        <TouchableOpacity
          style={[styles.updateBtn, updating && { opacity: 0.6 }]}
          disabled={updating}
          onPress={handleUpdateProgress}
        >
          <Text style={styles.updateBtnText}>{updating ? 'Updating...' : 'Update'}</Text>
        </TouchableOpacity>
      </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* History Modal */}
      <Modal visible={showHistory} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Progress History ({task.taskNumber})</Text>
              <TouchableOpacity onPress={() => setShowHistory(false)}>
                <Text style={styles.closeText}>Close</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ gap: 10, paddingBottom: 20 }}>
              {loadingHistory ? (
                <ActivityIndicator color="#0B3B75" style={{ marginTop: 20 }} />
              ) : history.length === 0 ? (
                <Text style={styles.emptyHistory}>No progress updates yet.</Text>
              ) : (
                history.map((item) => {
                  const sc = STATUS_COLORS[item.status] || STATUS_COLORS.NOT_STARTED;
                  return (
                    <View key={item.id} style={styles.historyCard}>
                      <View style={styles.historyTop}>
                        <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                          <Text style={[styles.statusBadgeText, { color: sc.text }]}>
                            {STATUS_LABELS[item.status]}
                          </Text>
                        </View>
                        <Text style={styles.historyDate}>
                          {new Date(item.createdAt).toLocaleString()}
                        </Text>
                      </View>
                      <Text style={styles.historyNote}>
                        {item.progressUpdate || 'Status updated without note'}
                      </Text>
                      <Text style={styles.historyAuthor}>
                        Updated by: {item.updatedBy.fullName}
                      </Text>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  topNav: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  topNavTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', flex: 1, textAlign: 'center' },
  navActions: { flexDirection: 'row', gap: 8 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  navBtn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  navBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  taskNumber: { fontSize: 13, fontWeight: '700', color: '#0B3B75' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  title: { fontSize: 18, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  description: { fontSize: 14, color: '#475569', lineHeight: 20, marginBottom: 12 },
  instructionsBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  instructionsTitle: { fontSize: 12, fontWeight: '700', color: '#92400E', marginBottom: 2 },
  instructionsText: { fontSize: 13, color: '#78350F' },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 12,
  },
  detailItem: { width: '47%' },
  detailLabel: { fontSize: 11, color: '#64748B' },
  detailValue: { fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
  subLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 8, marginTop: 6 },
  tilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  tile: {
    width: '48%',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  tileActive: {
    borderColor: '#0B3B75',
    backgroundColor: '#EFF6FF',
  },
  tileText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  tileTextActive: { color: '#0B3B75', fontWeight: '700' },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 14,
  },
  updateBtn: {
    backgroundColor: '#0B3B75',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  updateBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '80%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  closeText: { fontSize: 14, fontWeight: '700', color: '#0B3B75' },
  emptyHistory: { textAlign: 'center', color: '#64748B', paddingVertical: 24 },
  historyCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyDate: { fontSize: 11, color: '#64748B' },
  historyNote: { fontSize: 13, color: '#0F172A', marginTop: 4 },
  historyAuthor: { fontSize: 12, color: '#475569', fontWeight: '600', marginTop: 2 },
});
