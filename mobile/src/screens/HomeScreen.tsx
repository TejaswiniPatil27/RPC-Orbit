import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { AnnouncementPriority, EmployeeAnnouncement, fetchAnnouncements } from '../api/announcements';
import { AttendanceIcon } from '../components/AttendanceIcon';
import { useAuth } from '../context/AuthContext';
import {
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  TaskItem,
} from './TasksScreen';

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

const getTimeGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning,';
  if (hour < 17) return 'Good afternoon,';
  return 'Good evening,';
};

const getInitials = (name?: string | null) => {
  if (!name?.trim()) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getLocalDateString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = () =>
  new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const formatShortTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '--:--';

const formatWorkedDuration = (startIso?: string | null, endIso?: string | null) => {
  if (!startIso || !endIso) return null;
  const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return null;
  const totalMins = Math.floor(diffMs / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
};

const formatRelativeDate = (iso?: string | null) => {
  if (!iso) return '';
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24 && date.getDate() === now.getDate()) return `${diffHrs}h ago`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (
    date.getDate() === yesterday.getDate() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getFullYear() === yesterday.getFullYear()
  ) {
    return 'Yesterday';
  }
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
};

const ANNOUNCEMENT_META: Record<
  AnnouncementPriority,
  { label: string; bg: string; text: string; accent: string; surface: string; border: string }
> = {
  NORMAL: {
    label: 'Notice',
    bg: '#DBEAFE',
    text: '#1D4ED8',
    accent: '#1D4ED8',
    surface: '#F8FBFF',
    border: '#BFDBFE',
  },
  IMPORTANT: {
    label: 'Important',
    bg: '#FEF3C7',
    text: '#B45309',
    accent: '#D97706',
    surface: '#FFFBEB',
    border: '#FDE68A',
  },
  URGENT: {
    label: 'Urgent',
    bg: '#FEE2E2',
    text: '#B91C1C',
    accent: '#DC2626',
    surface: '#FFF5F5',
    border: '#FECACA',
  },
};

export const HomeScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [summary, setSummary] = useState<TaskSummaryResponse | null>(null);
  const [latestAnnouncement, setLatestAnnouncement] = useState<EmployeeAnnouncement | null>(null);
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadToday = useCallback(async () => {
    try {
      const { data } = await api.get('/attendance/today');
      setTodayRecord(data.record);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const loadTaskSummary = useCallback(async () => {
    try {
      const { data } = await api.get<TaskSummaryResponse>('/tasks/summary', {
        params: {
          scope: 'my',
          date: getLocalDateString(),
          tzOffsetMinutes: new Date().getTimezoneOffset(),
        },
      });
      setSummary(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const loadAnnouncements = useCallback(async () => {
    try {
      const res = await fetchAnnouncements();
      setUnreadAnnouncements(res.unreadCount);
      setLatestAnnouncement(res.items[0] ?? null);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const loadAll = useCallback(async () => {
    await Promise.all([loadToday(), loadTaskSummary(), loadAnnouncements()]);
  }, [loadToday, loadTaskSummary, loadAnnouncements]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadAll();
    } finally {
      setRefreshing(false);
    }
  }, [loadAll]);

  const progressPct = summary?.todayProgress.percentage ?? 0;
  const completedCount = summary?.todayProgress.completed ?? 0;
  const totalTodayCount = summary?.todayProgress.total ?? 0;
  const counts = summary?.counts ?? { notStarted: 0, inProgress: 0, completed: 0, cancelled: 0 };
  const todayTasks = summary?.todayTasks ?? [];

  const goToTasks = () => navigation.navigate('Tasks');
  const goToTaskDetails = (taskId: string) =>
    navigation.navigate('TaskDetails', { taskId });
  const goToAttendance = () => navigation.navigate('Attendance');
  const goToRaiseQuery = () => navigation.navigate('RaiseQuery');
  const goToAnnouncements = () => navigation.navigate('Announcements');

  const isPunchedIn = Boolean(todayRecord?.punchInTime);
  const isCompleted = Boolean(todayRecord?.punchInTime && todayRecord?.punchOutTime);

  const attendanceTheme = !isPunchedIn
    ? {
        label: 'Not In',
        bg: '#F1F5F9',
        text: '#475569',
        dot: '#64748B',
        accent: '#0B3B75',
        iconBg: '#EFF6FF',
        iconColor: '#0B3B75',
      }
    : !isCompleted
      ? {
          label: 'Active',
          bg: '#DCFCE7',
          text: '#15803D',
          dot: '#16A34A',
          accent: '#16A34A',
          iconBg: '#ECFDF5',
          iconColor: '#15803D',
        }
      : {
          label: 'Done',
          bg: '#DBEAFE',
          text: '#1D4ED8',
          dot: '#2563EB',
          accent: '#2563EB',
          iconBg: '#EFF6FF',
          iconColor: '#1D4ED8',
        };

  const workedDuration = formatWorkedDuration(todayRecord?.punchInTime, todayRecord?.punchOutTime);
  const attendanceMetaLine = !isPunchedIn
    ? `${user?.shiftStartTime || '10:00'}–${user?.shiftEndTime || '18:30'} • Punch in`
    : !isCompleted
      ? `In ${formatShortTime(todayRecord?.punchInTime)}${todayRecord?.punchInMode ? ` • ${todayRecord.punchInMode}` : ''}`
      : `${formatShortTime(todayRecord?.punchInTime)}–${formatShortTime(todayRecord?.punchOutTime)}${workedDuration ? ` • ${workedDuration}` : ''}`;

  const announcementPriority = latestAnnouncement?.priority ?? 'NORMAL';
  const announcementStyle = ANNOUNCEMENT_META[announcementPriority];
  const hasUnreadAnnouncement = unreadAnnouncements > 0;
  const isLatestUnread = Boolean(latestAnnouncement && !latestAnnouncement.isRead);

  return (
    <View style={styles.screenWrap}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.contentContainer,
          { paddingTop: Math.max(insets.top, 12) + 8 },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1D4ED8']} />}
      >
        {/* Top Greeting Header */}
        <View style={styles.greetingRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{getInitials(user?.fullName)}</Text>
          </View>
          <View style={styles.greetingTextWrap}>
            <Text style={styles.greetingSub}>{getTimeGreeting()}</Text>
            <Text style={styles.greetingName} numberOfLines={1}>
              {user?.fullName || 'Employee'}
            </Text>
            <Text style={styles.greetingDate}>
              {formatDisplayDate()} • {user?.employeeCode} • Shift {user?.shiftStartTime || '10:00'}–{user?.shiftEndTime || '18:30'}
            </Text>
          </View>
        </View>

        {/* Today's Progress Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroAccentBlob} />
          <View style={styles.heroRow}>
            <View style={styles.heroLeft}>
              <Text style={styles.heroTitle}>Today&apos;s Progress</Text>
              <Text style={styles.heroPercent}>{progressPct}%</Text>
              <Text style={styles.heroSub}>
                {completedCount} of {totalTodayCount} tasks completed
              </Text>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, progressPct))}%` }]} />
              </View>
            </View>

            {/* Decorative Checklist Graphic */}
            <View style={styles.heroGraphic}>
              <View style={styles.graphicCard}>
                <View style={styles.graphicLineRow}>
                  <View style={styles.graphicDot} />
                  <View style={styles.graphicBarShort} />
                </View>
                <View style={styles.graphicLineRow}>
                  <View style={styles.graphicDot} />
                  <View style={styles.graphicBarLong} />
                </View>
                <View style={styles.graphicLineRow}>
                  <View style={styles.graphicDot} />
                  <View style={styles.graphicBarMid} />
                </View>
              </View>
              <View style={styles.graphicLaptopBase} />
            </View>
          </View>
        </View>

        {/* 3-Column Status Count Row */}
        <View style={styles.statusRow}>
          <TouchableOpacity style={styles.statusCard} activeOpacity={0.8} onPress={goToTasks}>
            <View style={[styles.statusIconBox, { backgroundColor: '#EFF6FF' }]}>
              <View style={[styles.statusDotIcon, { borderColor: '#3B82F6' }]} />
            </View>
            <View>
              <Text style={styles.statusCount}>{counts.notStarted}</Text>
              <Text style={styles.statusLabel}>NotStarted</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.statusCard} activeOpacity={0.8} onPress={goToTasks}>
            <View style={[styles.statusIconBox, { backgroundColor: '#FFF7ED' }]}>
              <View style={[styles.statusBarIcon, { backgroundColor: '#F59E0B' }]} />
              <View style={[styles.statusBarIcon, { backgroundColor: '#F59E0B', width: 10 }]} />
            </View>
            <View>
              <Text style={styles.statusCount}>{counts.inProgress}</Text>
              <Text style={styles.statusLabel}>InProgress</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.statusCard} activeOpacity={0.8} onPress={goToTasks}>
            <View style={[styles.statusIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Text style={styles.checkGlyph}>✓</Text>
            </View>
            <View>
              <Text style={styles.statusCount}>{counts.completed}</Text>
              <Text style={styles.statusLabel}>Completed</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Compact 2-Column Horizontal Modules: Attendance & Announcements */}
        <View style={styles.dualRow}>
          {/* Attendance Module */}
          <TouchableOpacity
            style={styles.dualCard}
            activeOpacity={0.84}
            onPress={goToAttendance}
          >
            <View style={[styles.dualAccentBar, { backgroundColor: attendanceTheme.accent }]} />
            <View style={styles.dualBody}>
              <View style={styles.dualTopRow}>
                <View style={[styles.dualIconBox, { backgroundColor: attendanceTheme.iconBg }]}>
                  <AttendanceIcon
                    name={isCompleted ? 'checkCircle' : 'clockIn'}
                    color={attendanceTheme.iconColor}
                    size={15}
                  />
                </View>
                <View style={[styles.dualPill, { backgroundColor: attendanceTheme.bg }]}>
                  <View style={[styles.dualDot, { backgroundColor: attendanceTheme.dot }]} />
                  <Text style={[styles.dualPillText, { color: attendanceTheme.text }]} numberOfLines={1}>
                    {attendanceTheme.label}
                  </Text>
                </View>
              </View>

              <View style={styles.dualTitleRow}>
                <Text style={styles.dualTitle} numberOfLines={1}>
                  Attendance
                </Text>
                <Text style={styles.dualChevron}>›</Text>
              </View>

              <Text style={styles.dualSub} numberOfLines={1}>
                {attendanceMetaLine}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Announcements Module */}
          <TouchableOpacity
            style={[
              styles.dualCard,
              isLatestUnread && {
                backgroundColor: announcementStyle.surface,
                borderColor: announcementStyle.border,
              },
            ]}
            activeOpacity={0.84}
            onPress={goToAnnouncements}
          >
            {isLatestUnread ? (
              <View style={[styles.dualAccentBar, { backgroundColor: announcementStyle.accent }]} />
            ) : null}
            <View style={styles.dualBody}>
              <View style={styles.dualTopRow}>
                <View
                  style={[
                    styles.dualIconBox,
                    {
                      backgroundColor: latestAnnouncement
                        ? isLatestUnread
                          ? announcementStyle.bg
                          : '#FEF3C7'
                        : '#F1F5F9',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.bellDome,
                      {
                        borderColor: latestAnnouncement
                          ? isLatestUnread
                            ? announcementStyle.text
                            : '#D97706'
                          : '#94A3B8',
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.bellClapper,
                      {
                        backgroundColor: latestAnnouncement
                          ? isLatestUnread
                            ? announcementStyle.text
                            : '#D97706'
                          : '#94A3B8',
                      },
                    ]}
                  />
                  {hasUnreadAnnouncement ? (
                    <View
                      style={[
                        styles.iconUnreadDot,
                        {
                          backgroundColor:
                            latestAnnouncement?.priority === 'URGENT' && isLatestUnread
                              ? '#DC2626'
                              : '#1D4ED8',
                        },
                      ]}
                    />
                  ) : null}
                </View>

                {hasUnreadAnnouncement ? (
                  <View
                    style={[
                      styles.dualPill,
                      {
                        backgroundColor:
                          latestAnnouncement?.priority === 'URGENT' && isLatestUnread
                            ? '#FEE2E2'
                            : '#DBEAFE',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dualPillText,
                        {
                          color:
                            latestAnnouncement?.priority === 'URGENT' && isLatestUnread
                              ? '#B91C1C'
                              : '#1D4ED8',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {unreadAnnouncements} new
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.dualPill, { backgroundColor: '#F1F5F9' }]}>
                    <Text style={[styles.dualPillText, { color: '#64748B' }]} numberOfLines={1}>
                      All read
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.dualTitleRow}>
                <Text style={styles.dualTitle} numberOfLines={1}>
                  Notices
                </Text>
                {latestAnnouncement?.createdAt ? (
                  <Text style={styles.dualTime} numberOfLines={1}>
                    {formatRelativeDate(latestAnnouncement.createdAt)}
                  </Text>
                ) : (
                  <Text style={styles.dualChevron}>›</Text>
                )}
              </View>

              <Text style={styles.dualSub} numberOfLines={1}>
                {latestAnnouncement ? latestAnnouncement.title : 'No active notices'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Today's Task Section (Renamed from Pending Tasks, displays today's due date tasks) */}
        <View style={styles.todayTasksHeader}>
          <Text style={styles.todayTasksTitle}>Today&apos;s Task</Text>
          <TouchableOpacity onPress={goToTasks}>
            <Text style={styles.viewAllText}>View all &gt;</Text>
          </TouchableOpacity>
        </View>

        {todayTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Text style={styles.emptyCheck}>✓</Text>
            </View>
            <Text style={styles.emptyTitle}>You&apos;re all caught up</Text>
            <Text style={styles.emptySub}>There are no tasks due today.</Text>
          </View>
        ) : (
          <View style={styles.taskList}>
            {todayTasks.map((task) => {
              const st = STATUS_COLORS[task.status] || STATUS_COLORS.NOT_STARTED;
              const pr = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.MEDIUM;
              return (
                <TouchableOpacity
                  key={task.id}
                  style={styles.taskItemCard}
                  activeOpacity={0.8}
                  onPress={() => goToTaskDetails(task.id)}
                >
                  <View style={styles.taskItemTop}>
                    <Text style={styles.taskNumber}>{task.taskNumber}</Text>
                    <View style={styles.taskBadgesRow}>
                      <View style={[styles.badge, { backgroundColor: pr.bg }]}>
                        <Text style={[styles.badgeText, { color: pr.text }]}>
                          {PRIORITY_LABELS[task.priority]}
                        </Text>
                      </View>
                      <View style={[styles.badge, { backgroundColor: st.bg }]}>
                        <Text style={[styles.badgeText, { color: st.text }]}>
                          {STATUS_LABELS[task.status]}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Text style={styles.taskTitle} numberOfLines={2}>
                    {task.title}
                  </Text>
                  <Text style={styles.taskMeta}>
                    Due today • {task.assignee?.fullName || 'Unassigned'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Floating Raise Query Button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.88}
        onPress={goToRaiseQuery}
      >
        <Text style={styles.fabIcon}>+</Text>
        <Text style={styles.fabText}>Raise Query</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  screenWrap: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  contentContainer: { padding: 16, paddingBottom: 88 },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700', color: '#1E3A8A' },
  greetingTextWrap: { flex: 1 },
  greetingSub: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  greetingName: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  greetingDate: { fontSize: 11, color: '#64748B', marginTop: 2 },
  heroCard: {
    backgroundColor: '#0B3B75',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  heroAccentBlob: {
    position: 'absolute',
    right: -20,
    top: -10,
    width: 140,
    height: 180,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heroLeft: { flex: 1 },
  heroTitle: { color: '#DBEAFE', fontSize: 13, fontWeight: '600' },
  heroPercent: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 4 },
  heroSub: { color: '#E0E7FF', fontSize: 12, marginTop: 2, marginBottom: 12 },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  heroGraphic: { alignItems: 'center', justifyContent: 'center', width: 92 },
  graphicCard: {
    width: 82,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 10,
    padding: 8,
    gap: 6,
  },
  graphicLineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  graphicDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' },
  graphicBarShort: { height: 5, width: 28, borderRadius: 3, backgroundColor: '#CBD5E1' },
  graphicBarLong: { height: 5, width: 42, borderRadius: 3, backgroundColor: '#CBD5E1' },
  graphicBarMid: { height: 5, width: 34, borderRadius: 3, backgroundColor: '#CBD5E1' },
  graphicLaptopBase: {
    width: 64,
    height: 22,
    marginTop: 5,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.75)',
    borderRadius: 4,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  statusCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  statusDotIcon: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  statusBarIcon: { width: 14, height: 2.5, borderRadius: 2 },
  checkGlyph: { color: '#10B981', fontSize: 16, fontWeight: '800' },
  statusCount: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  statusLabel: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  dualRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  dualCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  dualAccentBar: {
    width: 3,
  },
  dualBody: {
    flex: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
    minWidth: 0,
  },
  dualTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 8,
  },
  dualIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconUnreadDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
  },
  dualPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    maxWidth: 82,
  },
  dualDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  dualPillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  dualTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  dualTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
  },
  dualTime: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
  },
  dualChevron: {
    fontSize: 16,
    fontWeight: '600',
    color: '#94A3B8',
    lineHeight: 16,
  },
  dualSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  bellDome: {
    width: 11,
    height: 10,
    borderTopLeftRadius: 5.5,
    borderTopRightRadius: 5.5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    borderWidth: 1.6,
  },
  bellClapper: {
    width: 4.5,
    height: 2,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    marginTop: 1,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#0B3B75',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 999,
    shadowColor: '#0B3B75',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  fabIcon: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 20,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  todayTasksHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 10,
  },
  todayTasksTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  viewAllText: { fontSize: 13, fontWeight: '600', color: '#1D4ED8' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyCheck: { color: '#16A34A', fontSize: 20, fontWeight: '700' },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  emptySub: { fontSize: 12, color: '#64748B', marginTop: 4 },
  taskList: { gap: 10 },
  taskItemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  taskItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  taskNumber: { fontSize: 12, fontWeight: '700', color: '#1D4ED8' },
  taskBadgesRow: { flexDirection: 'row', gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  taskTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  taskMeta: { fontSize: 12, color: '#64748B', marginTop: 4 },
});
