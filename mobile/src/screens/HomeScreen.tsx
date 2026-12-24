import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { api } from '../api/client';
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

export const HomeScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [summary, setSummary] = useState<TaskSummaryResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [workModalVisible, setWorkModalVisible] = useState(false);
  const [workSummary, setWorkSummary] = useState('');
  const [tasksCompleted, setTasksCompleted] = useState('');
  const [correctionModalVisible, setCorrectionModalVisible] = useState(false);
  const [corrDate, setCorrDate] = useState(new Date().toISOString().slice(0, 10));
  const [corrPunchIn, setCorrPunchIn] = useState('');
  const [corrPunchOut, setCorrPunchOut] = useState('');
  const [corrReason, setCorrReason] = useState('');
  const [loading, setLoading] = useState(false);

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

  const loadAll = useCallback(async () => {
    await Promise.all([loadToday(), loadTaskSummary()]);
  }, [loadToday, loadTaskSummary]);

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

  const getCurrentCoords = async (): Promise<{ latitude: number; longitude: number }> => {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      throw new Error('Location services are disabled. Please enable Location Services in device settings.');
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Location permission denied. Please enable location access to punch in.');
    }

    const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Location request timed out')), ms)),
      ]);

    try {
      const pos = await withTimeout(
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        }),
        8000,
      );
      return {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
    } catch {
      try {
        const balanced = await withTimeout(
          Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          }),
          8000,
        );
        return {
          latitude: balanced.coords.latitude,
          longitude: balanced.coords.longitude,
        };
      } catch {
        const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: 120000 });
        if (lastKnown) {
          return {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          };
        }
        throw new Error(
          'Unable to determine your current location. Ensure GPS/Wi-Fi is enabled (or set a simulated location in iOS Simulator under Features > Location) and try again.',
        );
      }
    }
  };

  const handlePunchIn = async (mode: 'GEOFENCE' | 'LIVE_WFH') => {
    setLoading(true);
    try {
      const coords = await getCurrentCoords();
      await api.post('/attendance/punch-in', {
        mode,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      await loadToday();
      Alert.alert('Success', mode === 'GEOFENCE' ? 'Office/Site Punch-In recorded.' : 'Live WFH Attendance recorded.');
    } catch (err: any) {
      const rawMessage =
        err.response?.data?.message ||
        (err.request ? `Cannot reach server at ${api.defaults.baseURL}.` : err.message) ||
        'Could not get location';
      const message = Array.isArray(rawMessage) ? rawMessage.join('\n') : String(rawMessage);
      Alert.alert('Punch-In Failed', message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitWorkStatus = async () => {
    if (!workSummary.trim()) {
      Alert.alert('Required', 'Please enter your daily work summary for your HOD.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/attendance/daily-work-status', {
        summary: workSummary.trim(),
        tasksCompleted: tasksCompleted.trim() || undefined,
      });
      setWorkModalVisible(false);
      setWorkSummary('');
      setTasksCompleted('');
      Alert.alert('Submitted', 'Daily work status saved! You can now Punch Out.');
      loadToday();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit daily work status');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCorrection = async () => {
    const dateVal = corrDate.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
      Alert.alert('Invalid Date', 'Please enter the date in YYYY-MM-DD format.');
      return;
    }
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (corrPunchIn.trim() && !timeRegex.test(corrPunchIn.trim())) {
      Alert.alert('Invalid Punch-In Time', 'Use 24-hour HH:MM format (e.g. 10:00).');
      return;
    }
    if (corrPunchOut.trim() && !timeRegex.test(corrPunchOut.trim())) {
      Alert.alert('Invalid Punch-Out Time', 'Use 24-hour HH:MM format (e.g. 18:30).');
      return;
    }
    if (!corrReason.trim()) {
      Alert.alert('Required', 'Please enter a reason for the attendance correction.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/attendance/corrections', {
        date: dateVal,
        requestedPunchIn: corrPunchIn.trim()
          ? new Date(`${dateVal}T${corrPunchIn.trim()}:00`).toISOString()
          : undefined,
        requestedPunchOut: corrPunchOut.trim()
          ? new Date(`${dateVal}T${corrPunchOut.trim()}:00`).toISOString()
          : undefined,
        reason: corrReason.trim(),
      });
      setCorrectionModalVisible(false);
      setCorrPunchIn('');
      setCorrPunchOut('');
      setCorrReason('');
      Alert.alert('Submitted', 'Attendance correction request sent for HR/Admin review.');
    } catch (err: any) {
      const rawMessage = err.response?.data?.message || 'Failed to submit correction request';
      Alert.alert('Error', Array.isArray(rawMessage) ? rawMessage.join('\n') : String(rawMessage));
    } finally {
      setLoading(false);
    }
  };

  const handlePunchOut = async () => {
    if (!todayRecord?.dailyWorkStatusSubmitted) {
      Alert.alert(
        'Daily Work Status Required',
        'Per company policy, you must submit your Daily Work Status to your HOD before punching out.',
        [{ text: 'Submit Now', onPress: () => setWorkModalVisible(true) }],
      );
      return;
    }

    setLoading(true);
    try {
      const coords = await getCurrentCoords().catch(() => ({ latitude: undefined, longitude: undefined }));
      await api.post('/attendance/punch-out', coords);
      Alert.alert('Punched Out', 'Your check-out has been recorded.');
      loadToday();
    } catch (err: any) {
      Alert.alert('Punch-Out Failed', err.response?.data?.message || 'Error punching out');
    } finally {
      setLoading(false);
    }
  };

  const progressPct = summary?.todayProgress.percentage ?? 0;
  const completedCount = summary?.todayProgress.completed ?? 0;
  const totalTodayCount = summary?.todayProgress.total ?? 0;
  const counts = summary?.counts ?? { notStarted: 0, inProgress: 0, completed: 0, cancelled: 0 };
  const todayTasks = summary?.todayTasks ?? [];

  const goToTasks = () => navigation.navigate('Tasks', { screen: 'TasksList' });
  const goToTaskDetails = (taskId: string) =>
    navigation.navigate('Tasks', { screen: 'TaskDetails', params: { taskId } });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.contentContainer, { paddingTop: Math.max(insets.top, 12) + 8 }]}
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

      {/* Existing Today's Attendance Card (Preserved) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Today&apos;s Attendance</Text>

        {!todayRecord?.punchInTime ? (
          <View style={styles.btnGroup}>
            <TouchableOpacity
              style={[styles.btn, styles.btnPrimary, loading && styles.btnDisabled]}
              disabled={loading}
              onPress={() => handlePunchIn('GEOFENCE')}
            >
              <Text style={styles.btnText}>
                {loading ? 'Getting location & punching in...' : 'Office / Site Punch In (Geofence)'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnSecondary, loading && styles.btnDisabled]}
              disabled={loading}
              onPress={() => handlePunchIn('LIVE_WFH')}
            >
              <Text style={styles.btnText}>Live WFH Punch In (GPS + Time)</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.statusBox}>
            <Text style={styles.statusLine}>Status: {todayRecord.status}</Text>
            <Text style={styles.statusLine}>
              Punched In: {new Date(todayRecord.punchInTime).toLocaleTimeString()} ({todayRecord.punchInMode})
            </Text>
            <Text style={styles.statusLine}>
              Daily Work Status:{' '}
              {todayRecord.dailyWorkStatusSubmitted ? 'Submitted ✓' : 'Pending (Required before Punch-Out)'}
            </Text>

            {!todayRecord.dailyWorkStatusSubmitted && (
              <TouchableOpacity style={[styles.btn, styles.btnWarning]} onPress={() => setWorkModalVisible(true)}>
                <Text style={styles.btnText}>Submit Daily Work Status</Text>
              </TouchableOpacity>
            )}

            {!todayRecord.punchOutTime ? (
              <TouchableOpacity
                style={[styles.btn, styles.btnDanger]}
                disabled={loading}
                onPress={handlePunchOut}
              >
                <Text style={styles.btnText}>Punch Out</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.statusLine}>
                Punched Out: {new Date(todayRecord.punchOutTime).toLocaleTimeString()} ({todayRecord.workingMinutes} mins)
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Existing Attendance Correction Card (Preserved) */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Attendance Correction</Text>
        <Text style={styles.helperText}>
          Missed a punch-in or punch-out? Submit a correction request for HR/Admin approval.
        </Text>
        <TouchableOpacity
          style={[styles.btn, styles.btnSecondary]}
          onPress={() => setCorrectionModalVisible(true)}
        >
          <Text style={styles.btnText}>Request Attendance Correction</Text>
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

      {/* Daily Work Status Modal */}
      <Modal visible={workModalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Daily Work Status Update (HOD)</Text>
            <TextInput
              style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
              multiline
              placeholder="Summarize today's work..."
              value={workSummary}
              onChangeText={setWorkSummary}
            />
            <TextInput
              style={styles.input}
              placeholder="Completed tasks / refs (optional)"
              value={tasksCompleted}
              onChangeText={setTasksCompleted}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.btn, { flex: 1, backgroundColor: '#94A3B8' }]}
                onPress={() => setWorkModalVisible(false)}
              >
                <Text style={styles.btnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnPrimary, { flex: 1 }]}
                onPress={handleSubmitWorkStatus}
              >
                <Text style={styles.btnText}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Attendance Correction Modal */}
      <Modal visible={correctionModalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Request Attendance Correction</Text>
            <TextInput
              style={styles.input}
              placeholder="Date (YYYY-MM-DD)"
              value={corrDate}
              onChangeText={setCorrDate}
            />
            <TextInput
              style={styles.input}
              placeholder="Requested Punch-In (HH:MM, optional)"
              value={corrPunchIn}
              onChangeText={setCorrPunchIn}
            />
            <TextInput
              style={styles.input}
              placeholder="Requested Punch-Out (HH:MM, optional)"
              value={corrPunchOut}
              onChangeText={setCorrPunchOut}
            />
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              multiline
              placeholder="Reason for correction..."
              value={corrReason}
              onChangeText={setCorrReason}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.btn, { flex: 1, backgroundColor: '#94A3B8' }]}
                onPress={() => setCorrectionModalVisible(false)}
              >
                <Text style={styles.btnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnPrimary, { flex: 1 }]}
                onPress={handleSubmitCorrection}
              >
                <Text style={styles.btnText}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Loading Modal */}
      <Modal visible={loading} transparent animationType="fade">
        <View style={styles.loaderBackdrop}>
          <View style={styles.loaderCard}>
            <ActivityIndicator size="large" color="#0B3B75" />
            <Text style={styles.loaderText}>Processing attendance...</Text>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  contentContainer: { padding: 16, paddingBottom: 32 },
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
    backgroundColor: '#1D4ED8',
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
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
  btnGroup: { gap: 10 },
  btn: { borderRadius: 10, paddingVertical: 13, alignItems: 'center', marginTop: 8 },
  btnPrimary: { backgroundColor: '#0B3B75' },
  btnSecondary: { backgroundColor: '#1E6FD9' },
  btnWarning: { backgroundColor: '#D97706' },
  btnDanger: { backgroundColor: '#DC2626' },
  btnDisabled: { opacity: 0.65 },
  btnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  statusBox: { gap: 6 },
  statusLine: { fontSize: 14, color: '#334155' },
  helperText: { fontSize: 13, color: '#64748B', marginBottom: 8 },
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
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 20 },
  loaderBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 24,
    paddingHorizontal: 28,
    alignItems: 'center',
    gap: 12,
    elevation: 5,
  },
  loaderText: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 12 },
});
