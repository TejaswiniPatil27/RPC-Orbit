import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { useAuth } from '../context/AuthContext';
import {
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_DOT_COLORS,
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

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'No due date';

const formatActionDateTime = (value: string) => {
  const d = new Date(value);
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} at ${timePart}`;
};

const getInitials = (name?: string | null) => {
  if (!name?.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getDueDateStatus = (dueDate: string | null, status: TaskStatus) => {
  if (!dueDate || status === 'COMPLETED' || status === 'CANCELLED') return null;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const due = new Date(dueDate);
  const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();

  if (dueStart < todayStart) return { label: 'Overdue', bg: '#FEE2E2', text: '#B91C1C' };
  if (dueStart === todayStart) return { label: 'Due Today', bg: '#FEF3C7', text: '#B45309' };
  return null;
};

const ClockMiniIcon: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 13,
}) => {
  const scale = size / 13;
  return (
    <View
      style={[
        iconStyles.clockCircle,
        {
          borderColor: color,
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: Math.max(1.5, 1.4 * scale),
        },
      ]}
    >
      <View
        style={[
          iconStyles.clockHandV,
          {
            backgroundColor: color,
            height: 4 * scale,
            top: 2.3 * scale,
          },
        ]}
      />
      <View
        style={[
          iconStyles.clockHandH,
          {
            backgroundColor: color,
            width: 3.5 * scale,
            left: 5.5 * scale,
            top: 5.5 * scale,
          },
        ]}
      />
    </View>
  );
};

const SyncMiniIcon: React.FC<{ color: string }> = ({ color }) => (
  <View style={iconStyles.syncWrap}>
    <View style={[iconStyles.syncArcTop, { borderColor: color }]} />
    <View style={[iconStyles.syncArcBottom, { borderColor: color }]} />
  </View>
);

const CloseXIcon: React.FC<{ color?: string }> = ({ color = '#0F172A' }) => (
  <View style={iconStyles.closeWrap}>
    <View style={[iconStyles.closeBar, { backgroundColor: color, transform: [{ rotate: '45deg' }] }]} />
    <View style={[iconStyles.closeBar, { backgroundColor: color, transform: [{ rotate: '-45deg' }] }]} />
  </View>
);

const CheckMiniIcon: React.FC<{ color: string }> = ({ color }) => (
  <View style={[iconStyles.checkMark, { borderColor: color }]} />
);

export const TaskDetailsScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const { taskId } = route.params;
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [task, setTask] = useState<TaskItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [selectedStatus, setSelectedStatus] = useState<TaskStatus>('NOT_STARTED');
  const [progressUpdate, setProgressUpdate] = useState('');
  const [noteFocused, setNoteFocused] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadTask = useCallback(async () => {
    try {
      setLoadError(false);
      const { data } = await api.get<TaskItem>(`/tasks/${taskId}`);
      setTask(data);
      setSelectedStatus(data.status);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useFocusEffect(
    useCallback(() => {
      loadTask();
    }, [loadTask]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadTask();
    } finally {
      setRefreshing(false);
    }
  }, [loadTask]);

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

  const handleUpdateProgress = async () => {
    if (!task) return;
    setUpdating(true);
    try {
      const { data } = await api.post<TaskItem>(`/tasks/${task.id}/progress`, {
        status: selectedStatus,
        progressUpdate: progressUpdate.trim() || undefined,
      });
      setTask(data);
      setSelectedStatus(data.status);
      setProgressUpdate('');
      Alert.alert('Updated', 'Task progress updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update progress.');
    } finally {
      setUpdating(false);
    }
  };

  const renderTopBar = (taskNumber?: string, rightContent?: React.ReactNode) => (
    <View style={[styles.topNav, { paddingTop: Math.max(insets.top, 10) + 4 }]}>
      <View style={styles.topNavLeft}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <View style={styles.backChevron} />
        </TouchableOpacity>
        {taskNumber ? (
          <View style={styles.topIdBadge}>
            <Text style={styles.topIdText} numberOfLines={1}>
              {taskNumber}
            </Text>
          </View>
        ) : (
          <Text style={styles.topFallbackTitle}>Task Details</Text>
        )}
      </View>

      <View style={styles.navActions}>{rightContent}</View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        {renderTopBar()}
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0B3B75" />
          <Text style={styles.loadingText}>Loading task details...</Text>
        </View>
      </View>
    );
  }

  if (loadError || !task) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        {renderTopBar()}
        <View style={styles.center}>
          <View style={styles.errorCard}>
            <Text style={styles.errorTitle}>Unable to load task</Text>
            <Text style={styles.errorSubtitle}>
              Please check your connection and try again.
            </Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => {
                setLoading(true);
                loadTask();
              }}
            >
              <Text style={styles.retryBtnText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  const statusColor = STATUS_COLORS[task.status] || STATUS_COLORS.NOT_STARTED;
  const statusDotColor = STATUS_DOT_COLORS[task.status] || STATUS_DOT_COLORS.NOT_STARTED;
  const priorityColor = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.MEDIUM;
  const dueStatus = getDueDateStatus(task.dueDate, task.status);
  const isCreator = user?.id === task.createdById;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      {renderTopBar(
        task.taskNumber,
        <>
          {isCreator && (
            <TouchableOpacity
              style={styles.navSecondaryBtn}
              onPress={() => navigation.navigate('CreateEditTask', { task })}
              activeOpacity={0.75}
            >
              <Text style={styles.navSecondaryBtnText}>Edit</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.navPrimaryBtn}
            onPress={openHistory}
            activeOpacity={0.75}
          >
            <ClockMiniIcon color="#FFFFFF" />
            <Text style={styles.navPrimaryBtnText}>History</Text>
          </TouchableOpacity>
        </>,
      )}

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.container}
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 14) + 12 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0B3B75']} />
          }
        >
          {/* Full-Bleed Header & Description Band */}
          <View style={styles.headerSection}>
            <Text style={styles.title}>{task.title}</Text>

            <View style={styles.pillStrip}>
              <View style={[styles.statusBadge, { backgroundColor: statusColor.bg }]}>
                <View style={[styles.statusDot, { backgroundColor: statusDotColor }]} />
                <Text style={[styles.statusBadgeText, { color: statusColor.text }]}>
                  {STATUS_LABELS[task.status] || task.status}
                </Text>
              </View>

              <View style={[styles.priorityBadge, { backgroundColor: priorityColor.bg }]}>
                <Text style={[styles.priorityBadgeText, { color: priorityColor.text }]}>
                  {PRIORITY_LABELS[task.priority] || task.priority} Priority
                </Text>
              </View>

              {dueStatus && (
                <View style={[styles.priorityBadge, { backgroundColor: dueStatus.bg }]}>
                  <Text style={[styles.priorityBadgeText, { color: dueStatus.text }]}>
                    {dueStatus.label}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.descriptionWrap}>
              <Text style={styles.fieldHeading}>Description</Text>
              <Text style={[styles.description, !task.description && styles.emptyDescription]}>
                {task.description || 'No description provided.'}
              </Text>
            </View>

            {task.instructions ? (
              <View style={styles.instructionsBox}>
                <Text style={styles.instructionsTitle}>Instructions</Text>
                <Text style={styles.instructionsText}>{task.instructions}</Text>
              </View>
            ) : null}
          </View>

          {/* Structured Properties Table */}
          <View style={styles.sectionBlock}>
            <Text style={styles.blockTitle}>Details</Text>
            <View style={styles.propTable}>
              <View style={styles.propRow}>
                <Text style={styles.propLabel}>Assignee</Text>
                <View style={styles.propPersonValue}>
                  <View style={[styles.miniAvatar, styles.avatarPrimary]}>
                    <Text style={[styles.miniAvatarText, styles.avatarTextPrimary]}>
                      {getInitials(task.assignee?.fullName)}
                    </Text>
                  </View>
                  <Text style={styles.propValue} numberOfLines={1}>
                    {task.assignee?.fullName || 'Unassigned'}
                  </Text>
                </View>
              </View>

              <View style={styles.propRow}>
                <Text style={styles.propLabel}>Assigned By</Text>
                <View style={styles.propPersonValue}>
                  <View style={[styles.miniAvatar, styles.avatarNeutral]}>
                    <Text style={[styles.miniAvatarText, styles.avatarTextNeutral]}>
                      {getInitials(task.createdBy?.fullName)}
                    </Text>
                  </View>
                  <Text style={styles.propValue} numberOfLines={1}>
                    {task.createdBy?.fullName || '-'}
                  </Text>
                </View>
              </View>

              <View style={styles.propRow}>
                <Text style={styles.propLabel}>Due Date</Text>
                <Text style={styles.propValue}>{formatDate(task.dueDate)}</Text>
              </View>

              <View style={[styles.propRow, styles.propRowLast]}>
                <Text style={styles.propLabel}>
                  {task.completionDate ? 'Completed On' : 'Created On'}
                </Text>
                <Text
                  style={[
                    styles.propValue,
                    task.completionDate ? styles.completedValue : null,
                  ]}
                >
                  {formatDate(task.completionDate || task.createdAt)}
                </Text>
              </View>
            </View>
          </View>

          {/* Progress Workspace */}
          <View style={styles.sectionBlock}>
            <Text style={styles.blockTitle}>Update Progress</Text>
            <View style={styles.progressBox}>
              <View style={styles.tilesGrid}>
                {PROGRESS_TILES.map((tile) => {
                  const active = selectedStatus === tile.value;
                  const tileColors = STATUS_COLORS[tile.value];
                  const dotColor = STATUS_DOT_COLORS[tile.value];
                  return (
                    <TouchableOpacity
                      key={tile.value}
                      activeOpacity={0.8}
                      style={[
                        styles.tile,
                        active && {
                          backgroundColor: tileColors.bg,
                          borderColor: dotColor,
                        },
                      ]}
                      onPress={() => setSelectedStatus(tile.value)}
                    >
                      <View style={[styles.tileDot, { backgroundColor: dotColor }]} />
                      <Text
                        style={[
                          styles.tileText,
                          active && { color: tileColors.text, fontWeight: '700' },
                        ]}
                      >
                        {tile.label}
                      </Text>
                      {active && <CheckMiniIcon color={tileColors.text} />}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TextInput
                style={[styles.textArea, noteFocused && styles.textAreaFocused]}
                multiline
                numberOfLines={3}
                placeholder="Add progress note (optional)..."
                placeholderTextColor="#94A3B8"
                value={progressUpdate}
                onChangeText={setProgressUpdate}
                onFocus={() => {
                  setNoteFocused(true);
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 150);
                }}
                onBlur={() => setNoteFocused(false)}
              />

              <TouchableOpacity
                style={[styles.updateBtn, updating && styles.updateBtnDisabled]}
                disabled={updating}
                activeOpacity={0.85}
                onPress={handleUpdateProgress}
              >
                {updating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.updateBtnText}>Save Progress</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Action History Bottom Sheet Modal */}
      <Modal
        visible={showHistory}
        animationType="slide"
        transparent
        onRequestClose={() => setShowHistory(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalIconBox}>
                  <ClockMiniIcon color="#2563EB" size={18} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Action History</Text>
                  <Text style={styles.modalSubtitle}>
                    {loadingHistory
                      ? 'Loading events...'
                      : `${history.length + 1} recorded ${history.length + 1 === 1 ? 'event' : 'events'}`}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setShowHistory(false)}
                activeOpacity={0.75}
              >
                <CloseXIcon color="#0F172A" />
              </TouchableOpacity>
            </View>

            <ScrollView
              contentContainerStyle={styles.historyList}
              showsVerticalScrollIndicator={false}
            >
              {loadingHistory ? (
                <View style={styles.historyLoading}>
                  <ActivityIndicator color="#0B3B75" />
                  <Text style={styles.loadingText}>Loading history...</Text>
                </View>
              ) : (
                <>
                  {history.map((item) => {
                    const sc = STATUS_COLORS[item.status] || STATUS_COLORS.NOT_STARTED;
                    const hasNote = Boolean(item.progressUpdate?.trim());

                    return (
                      <View key={item.id} style={styles.timelineRow}>
                        <View style={styles.timelineRail}>
                          <View style={styles.timelineIconCircle}>
                            <SyncMiniIcon color="#2563EB" />
                          </View>
                          <View style={styles.timelineLine} />
                        </View>

                        <View style={[styles.timelineBody, styles.timelineBodySpaced]}>
                          <View style={styles.historyTop}>
                            <View style={[styles.historyStatusPill, { backgroundColor: sc.bg }]}>
                              <Text style={[styles.historyStatusText, { color: sc.text }]}>
                                {STATUS_LABELS[item.status]}
                              </Text>
                            </View>
                            <Text style={styles.historyDate}>
                              {formatActionDateTime(item.createdAt)}
                            </Text>
                          </View>

                          <Text style={styles.historyAuthorLine}>
                            Updated by{' '}
                            <Text style={styles.historyAuthorName}>
                              {item.updatedBy.fullName}
                            </Text>
                          </Text>

                          {hasNote && (
                            <View style={styles.historyNoteBubble}>
                              <Text style={styles.historyNote}>{item.progressUpdate}</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })}

                  {/* Task Created Event */}
                  <View style={styles.timelineRow}>
                    <View style={styles.timelineRail}>
                      <View style={[styles.timelineIconCircle, styles.timelineCreatedCircle]}>
                        <View style={styles.createdCheckBadge}>
                          <CheckMiniIcon color="#FFFFFF" />
                        </View>
                      </View>
                    </View>

                    <View style={styles.timelineBody}>
                      <View style={styles.historyTop}>
                        <View style={[styles.historyStatusPill, styles.createdStatusPill]}>
                          <Text style={[styles.historyStatusText, styles.createdStatusText]}>
                            Task Created
                          </Text>
                        </View>
                        <Text style={styles.historyDate}>
                          {formatActionDateTime(task.createdAt)}
                        </Text>
                      </View>

                      <Text style={styles.historyAuthorLine}>
                        Created by{' '}
                        <Text style={styles.historyAuthorName}>
                          {task.createdBy?.fullName || '-'}
                        </Text>
                      </Text>
                    </View>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const iconStyles = StyleSheet.create({
  clockCircle: {
    width: 13,
    height: 13,
    borderRadius: 6.5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockHandV: {
    width: 1.5,
    height: 4,
    position: 'absolute',
    top: 2.5,
    borderRadius: 1,
  },
  clockHandH: {
    width: 3.5,
    height: 1.5,
    position: 'absolute',
    left: 5.5,
    top: 5.5,
    borderRadius: 1,
  },
  checkMark: {
    width: 9,
    height: 5,
    borderLeftWidth: 1.75,
    borderBottomWidth: 1.75,
    transform: [{ rotate: '-45deg' }, { translateY: -1 }],
  },
  syncWrap: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncArcTop: {
    width: 10,
    height: 5,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    borderTopWidth: 1.6,
    borderLeftWidth: 1.6,
    borderRightWidth: 1.6,
    borderBottomWidth: 0,
    marginBottom: 1,
  },
  syncArcBottom: {
    width: 10,
    height: 5,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    borderBottomWidth: 1.6,
    borderLeftWidth: 1.6,
    borderRightWidth: 1.6,
    borderTopWidth: 0,
  },
  closeWrap: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBar: {
    position: 'absolute',
    width: 13,
    height: 2,
    borderRadius: 1,
  },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  /* App Theme Top Navigation Bar */
  topNav: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 14,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topNavLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    width: 8,
    height: 8,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }, { translateX: 1 }],
  },
  topIdBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  topIdText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  topFallbackTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navSecondaryBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 11,
    paddingVertical: 5.5,
    borderRadius: 7,
  },
  navSecondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  navPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 7,
  },
  navPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  loadingText: { marginTop: 8, fontSize: 13, color: '#64748B', fontWeight: '500' },
  errorCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    width: '100%',
    maxWidth: 320,
  },
  errorTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  errorSubtitle: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 14 },
  retryBtn: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 8,
  },
  retryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  /* Full-bleed Header & Description Section */
  headerSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 24,
    marginBottom: 8,
  },
  pillStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  priorityBadgeText: { fontSize: 11, fontWeight: '700' },
  descriptionWrap: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  fieldHeading: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: '#64748B',
    marginBottom: 4,
  },
  description: {
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 19,
  },
  emptyDescription: {
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  instructionsBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderLeftWidth: 3,
    borderLeftColor: '#D97706',
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
  },
  instructionsTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 2,
  },
  instructionsText: { fontSize: 12.5, color: '#78350F', lineHeight: 17 },

  /* Structured Section Blocks */
  sectionBlock: {
    marginTop: 12,
    paddingHorizontal: 14,
  },
  blockTitle: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: '#64748B',
    marginBottom: 6,
    marginLeft: 2,
  },
  propTable: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  propRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  propRowLast: {
    borderBottomWidth: 0,
  },
  propLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  propPersonValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  miniAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPrimary: { backgroundColor: '#DBEAFE' },
  avatarNeutral: { backgroundColor: '#E2E8F0' },
  miniAvatarText: { fontSize: 9.5, fontWeight: '700' },
  avatarTextPrimary: { color: '#0B3B75' },
  avatarTextNeutral: { color: '#334155' },
  propValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    flexShrink: 1,
  },
  completedValue: { color: '#047857' },

  /* Progress Workspace */
  progressBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
  },
  tilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  tile: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.25,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 8,
    backgroundColor: '#F8FAFC',
  },
  tileDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  tileText: { fontSize: 12.5, fontWeight: '600', color: '#475569' },
  textArea: {
    borderWidth: 1.25,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    minHeight: 66,
    textAlignVertical: 'top',
    fontSize: 13.5,
    color: '#0F172A',
    marginBottom: 10,
  },
  textAreaFocused: {
    borderColor: '#0B3B75',
    backgroundColor: '#FFFFFF',
  },
  updateBtn: {
    backgroundColor: '#0B3B75',
    borderRadius: 8,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateBtnDisabled: { opacity: 0.65 },
  updateBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '700' },

  /* Action History Bottom Sheet */
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  modalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 16,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 16.5, fontWeight: '700', color: '#0F172A' },
  modalSubtitle: { fontSize: 12.5, color: '#64748B', marginTop: 1 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyList: { paddingBottom: 12 },
  historyLoading: { paddingVertical: 28, alignItems: 'center' },
  emptyHistoryBox: { paddingVertical: 28, alignItems: 'center' },
  emptyHistoryTitle: { fontSize: 14, fontWeight: '700', color: '#334155', marginBottom: 4 },
  emptyHistory: { textAlign: 'center', fontSize: 12.5, color: '#64748B' },

  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRail: {
    alignItems: 'center',
    width: 28,
  },
  timelineIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineCreatedCircle: {
    backgroundColor: '#DCFCE7',
  },
  createdCheckBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createdStatusPill: {
    backgroundColor: '#DCFCE7',
  },
  createdStatusText: {
    color: '#15803D',
  },
  timelineLine: {
    width: 1.5,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  timelineBody: {
    flex: 1,
  },
  timelineBodySpaced: {
    paddingBottom: 18,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  historyStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  historyStatusText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  historyDate: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  historyAuthorLine: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 5,
  },
  historyAuthorName: {
    color: '#0F172A',
    fontWeight: '700',
  },
  historyNoteBubble: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 8,
  },
  historyNote: { fontSize: 13, color: '#0F172A', lineHeight: 18 },
});
