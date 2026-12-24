import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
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
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AttendanceIcon } from '../components/AttendanceIcon';
import { CalendarPickerCard } from '../components/CalendarModal';

const punchInImage = require('../assets/punch-in.jpg');
const punchOutImage = require('../assets/punch-out.jpg');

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

const formatYMD = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatHHMM = (date: Date) => {
  const hrs = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${hrs}:${mins}`;
};

const formatTimeDisplay = (date: Date | null) =>
  date
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Select time';

const formatDuration = (minutes?: number | null) => {
  if (minutes == null || Number.isNaN(minutes)) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
};

export const AttendanceScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(false);

  const [punchModeModalVisible, setPunchModeModalVisible] = useState(false);
  const [workModalVisible, setWorkModalVisible] = useState(false);
  const [workSummary, setWorkSummary] = useState('');
  const [tasksCompleted, setTasksCompleted] = useState('');

  const [correctionModalVisible, setCorrectionModalVisible] = useState(false);
  const [corrDateObj, setCorrDateObj] = useState<Date>(new Date());
  const [showCorrCalendar, setShowCorrCalendar] = useState(false);
  const [corrPunchInDate, setCorrPunchInDate] = useState<Date | null>(null);
  const [corrPunchOutDate, setCorrPunchOutDate] = useState<Date | null>(null);
  const [timePickerTarget, setTimePickerTarget] = useState<'in' | 'out' | null>(null);
  const [iosTempTime, setIosTempTime] = useState<Date>(new Date());
  const [corrReason, setCorrReason] = useState('');
  const corrScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const loadToday = useCallback(async () => {
    try {
      const { data } = await api.get('/attendance/today');
      setTodayRecord(data.record);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadToday();
    }, [loadToday]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadToday();
    } finally {
      setRefreshing(false);
    }
  }, [loadToday]);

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
    setPunchModeModalVisible(false);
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

  const getDefaultPickerTime = (target: 'in' | 'out') => {
    const existing = target === 'in' ? corrPunchInDate : corrPunchOutDate;
    if (existing) return existing;
    const base = new Date();
    base.setHours(target === 'in' ? 10 : 18, target === 'in' ? 0 : 30, 0, 0);
    return base;
  };

  const openTimePicker = (target: 'in' | 'out') => {
    Keyboard.dismiss();
    const initial = getDefaultPickerTime(target);
    setIosTempTime(initial);
    setTimePickerTarget(target);
  };

  const handleSubmitCorrection = async () => {
    const dateVal = formatYMD(corrDateObj);
    if (!corrReason.trim()) {
      Alert.alert('Required', 'Please enter a reason for the attendance correction.');
      return;
    }

    setLoading(true);
    try {
      await api.post('/attendance/corrections', {
        date: dateVal,
        requestedPunchIn: corrPunchInDate
          ? new Date(`${dateVal}T${formatHHMM(corrPunchInDate)}:00`).toISOString()
          : undefined,
        requestedPunchOut: corrPunchOutDate
          ? new Date(`${dateVal}T${formatHHMM(corrPunchOutDate)}:00`).toISOString()
          : undefined,
        reason: corrReason.trim(),
      });
      setCorrectionModalVisible(false);
      setCorrDateObj(new Date());
      setCorrPunchInDate(null);
      setCorrPunchOutDate(null);
      setTimePickerTarget(null);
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

  const isPunchedIn = Boolean(todayRecord?.punchInTime);
  const isPunchedOut = Boolean(todayRecord?.punchOutTime);
  const workSubmitted = Boolean(todayRecord?.dailyWorkStatusSubmitted);
  const workedDuration = formatDuration(todayRecord?.workingMinutes);

  const headerPill = !isPunchedIn
    ? { label: 'Not Punched In', bg: 'rgba(255,255,255,0.16)', text: '#E2E8F0' }
    : !isPunchedOut
      ? { label: 'Active Shift', bg: '#16A34A', text: '#FFFFFF' }
      : { label: 'Completed', bg: '#3B82F6', text: '#FFFFFF' };

  const canPunchIn = !isPunchedIn && !loading;
  const canPunchOut = isPunchedIn && !isPunchedOut && !loading;

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
        >
          <AttendanceIcon name="back" color="#FFFFFF" size={18} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Attendance</Text>
        <View style={[styles.headerPill, { backgroundColor: headerPill.bg }]}>
          <Text style={[styles.headerPillText, { color: headerPill.text }]}>{headerPill.label}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1D4ED8']} />}
      >
        {/* Compact Date & Shift Strip */}
        <View style={styles.infoStrip}>
          <View style={styles.infoStripLeft}>
            <AttendanceIcon name="calendar" color="#1D4ED8" size={16} />
            <Text style={styles.infoStripDate}>{formatDisplayDate()}</Text>
          </View>
          <Text style={styles.infoStripShift}>
            {user?.shiftStartTime || '10:00'}–{user?.shiftEndTime || '18:30'}
          </Text>
        </View>

        {/* Today's Attendance Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <AttendanceIcon name="clockIn" color="#0B3B75" size={18} />
              <Text style={styles.sectionTitle}>Today&apos;s Attendance</Text>
            </View>
            {todayRecord?.status ? (
              <View style={styles.statusChip}>
                <Text style={styles.statusChipText}>{todayRecord.status}</Text>
              </View>
            ) : null}
          </View>

          {/* Horizontal Punch-In & Punch-Out Buttons */}
          <View style={styles.punchRow}>
            {/* Punch-In Button */}
            <TouchableOpacity
              style={[
                styles.punchTile,
                canPunchIn ? styles.punchInActive : styles.punchTileDone,
              ]}
              activeOpacity={0.82}
              disabled={!canPunchIn}
              onPress={() => setPunchModeModalVisible(true)}
            >
              <Image source={punchInImage} style={styles.punchThumb} resizeMode="cover" />
              <View style={styles.punchTileHeader}>
                <AttendanceIcon
                  name={isPunchedIn ? 'checkCircle' : 'clockIn'}
                  color={isPunchedIn ? '#15803D' : '#0B3B75'}
                  size={16}
                />
                <Text style={styles.punchTileTitle}>Punch In</Text>
              </View>
              <Text style={styles.punchTileMeta} numberOfLines={1}>
                {isPunchedIn
                  ? `${formatShortTime(todayRecord.punchInTime)} • ${todayRecord.punchInMode}`
                  : 'Tap to check in'}
              </Text>
            </TouchableOpacity>

            {/* Punch-Out Button */}
            <TouchableOpacity
              style={[
                styles.punchTile,
                canPunchOut
                  ? styles.punchOutActive
                  : isPunchedOut
                    ? styles.punchTileDone
                    : styles.punchTileDisabled,
              ]}
              activeOpacity={0.82}
              disabled={!canPunchOut}
              onPress={handlePunchOut}
            >
              <Image source={punchOutImage} style={styles.punchThumb} resizeMode="cover" />
              <View style={styles.punchTileHeader}>
                <AttendanceIcon
                  name={isPunchedOut ? 'checkCircle' : 'power'}
                  color={canPunchOut ? '#DC2626' : isPunchedOut ? '#15803D' : '#94A3B8'}
                  size={16}
                />
                <Text
                  style={[
                    styles.punchTileTitle,
                    !canPunchOut && !isPunchedOut && styles.punchTileTitleMuted,
                  ]}
                >
                  Punch Out
                </Text>
              </View>
              <Text style={styles.punchTileMeta} numberOfLines={1}>
                {isPunchedOut
                  ? `${formatShortTime(todayRecord.punchOutTime)}${workedDuration ? ` • ${workedDuration}` : ''}`
                  : isPunchedIn
                    ? 'Tap to check out'
                    : 'Check in first'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Submit Daily Work Status Button */}
          <TouchableOpacity
            style={[
              styles.workStatusBtn,
              workSubmitted ? styles.workStatusDoneBtn : styles.btnWarning,
            ]}
            activeOpacity={0.85}
            disabled={workSubmitted || !isPunchedIn}
            onPress={() => setWorkModalVisible(true)}
          >
            <AttendanceIcon
              name={workSubmitted ? 'checkCircle' : 'clipboard'}
              color={workSubmitted ? '#15803D' : '#FFFFFF'}
              size={17}
            />
            <Text style={[styles.workStatusBtnText, workSubmitted && styles.workStatusDoneText]}>
              {workSubmitted ? 'Daily Work Status Submitted' : 'Submit Daily Work Status'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Compact Attendance Correction Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <AttendanceIcon name="edit" color="#1E6FD9" size={18} />
              <Text style={styles.sectionTitle}>Attendance Correction</Text>
            </View>
          </View>
          <Text style={styles.helperText}>
            Missed a punch? Request a correction for HR/Admin review.
          </Text>
          <TouchableOpacity
            style={[styles.btnRow, styles.btnSecondary]}
            activeOpacity={0.85}
            onPress={() => setCorrectionModalVisible(true)}
          >
            <AttendanceIcon name="calendar" color="#FFFFFF" size={16} />
            <Text style={styles.btnText}>Request Attendance Correction</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Punch-In Mode Picker Modal */}
      <Modal visible={punchModeModalVisible} animationType="fade" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={[styles.titleIconBadge, { backgroundColor: '#EFF6FF' }]}>
                <AttendanceIcon name="clockIn" color="#0B3B75" size={18} />
              </View>
              <Text style={styles.modalTitle}>Select Punch-In Mode</Text>
            </View>

            <TouchableOpacity
              style={[styles.modeBtn, styles.btnPrimary]}
              activeOpacity={0.85}
              onPress={() => handlePunchIn('GEOFENCE')}
            >
              <AttendanceIcon name="location" color="#FFFFFF" size={18} />
              <View style={{ flex: 1 }}>
                <Text style={styles.btnText}>Office / Site Punch In (Geofence)</Text>
                <Text style={styles.modeSubText}>Verified via office location</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeBtn, styles.btnSecondary]}
              activeOpacity={0.85}
              onPress={() => handlePunchIn('LIVE_WFH')}
            >
              <AttendanceIcon name="wfh" color="#FFFFFF" size={18} />
              <View style={{ flex: 1 }}>
                <Text style={styles.btnText}>Live WFH Punch In (GPS + Time)</Text>
                <Text style={styles.modeSubText}>Work from home with live GPS</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalBtn, styles.modalCancelBtn, { marginTop: 4 }]}
              onPress={() => setPunchModeModalVisible(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Daily Work Status Modal */}
      <Modal visible={workModalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={[styles.titleIconBadge, { backgroundColor: '#FFF7ED' }]}>
                <AttendanceIcon name="clipboard" color="#D97706" size={18} />
              </View>
              <Text style={styles.modalTitle}>Daily Work Status Update (HOD)</Text>
            </View>

            <Text style={styles.inputLabel}>Work Summary *</Text>
            <TextInput
              style={[styles.input, { height: 90, textAlignVertical: 'top' }]}
              multiline
              placeholder="Summarize today's work..."
              placeholderTextColor="#94A3B8"
              value={workSummary}
              onChangeText={setWorkSummary}
            />

            <Text style={styles.inputLabel}>Completed Tasks / Refs (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. ORBIT-104, client review"
              placeholderTextColor="#94A3B8"
              value={tasksCompleted}
              onChangeText={setTasksCompleted}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancelBtn]}
                onPress={() => setWorkModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.btnPrimary]}
                onPress={handleSubmitWorkStatus}
              >
                <Text style={styles.btnText}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Attendance Correction Modal */}
      <Modal
        visible={correctionModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (showCorrCalendar) {
            setShowCorrCalendar(false);
          } else {
            setTimePickerTarget(null);
            setCorrectionModalVisible(false);
          }
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdropKAV}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            ref={corrScrollRef}
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={[styles.titleIconBadge, { backgroundColor: '#EFF6FF' }]}>
                  <AttendanceIcon name="edit" color="#1D4ED8" size={18} />
                </View>
                <Text style={styles.modalTitle}>Request Attendance Correction</Text>
              </View>

              <Text style={styles.inputLabel}>Date *</Text>
              <TouchableOpacity
                style={styles.pickerField}
                activeOpacity={0.75}
                onPress={() => {
                  Keyboard.dismiss();
                  setTimePickerTarget(null);
                  setShowCorrCalendar(true);
                }}
              >
                <AttendanceIcon name="calendar" color="#64748B" size={16} />
                <Text style={styles.pickerFieldText}>
                  {corrDateObj.toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </Text>
              </TouchableOpacity>

              <View style={styles.twoColInputs}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Punch-In Time</Text>
                  <TouchableOpacity
                    style={styles.pickerField}
                    activeOpacity={0.75}
                    onPress={() => openTimePicker('in')}
                  >
                    <AttendanceIcon name="clockIn" color="#64748B" size={16} />
                    <Text
                      style={
                        corrPunchInDate ? styles.pickerFieldText : styles.pickerFieldPlaceholder
                      }
                      numberOfLines={1}
                    >
                      {formatTimeDisplay(corrPunchInDate)}
                    </Text>
                    {corrPunchInDate && (
                      <TouchableOpacity
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        onPress={() => setCorrPunchInDate(null)}
                      >
                        <Text style={styles.clearTimeText}>✕</Text>
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Punch-Out Time</Text>
                  <TouchableOpacity
                    style={styles.pickerField}
                    activeOpacity={0.75}
                    onPress={() => openTimePicker('out')}
                  >
                    <AttendanceIcon name="clockOut" color="#64748B" size={16} />
                    <Text
                      style={
                        corrPunchOutDate ? styles.pickerFieldText : styles.pickerFieldPlaceholder
                      }
                      numberOfLines={1}
                    >
                      {formatTimeDisplay(corrPunchOutDate)}
                    </Text>
                    {corrPunchOutDate && (
                      <TouchableOpacity
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        onPress={() => setCorrPunchOutDate(null)}
                      >
                        <Text style={styles.clearTimeText}>✕</Text>
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {Platform.OS === 'ios' && timePickerTarget && (
                <View style={styles.iosPickerBox}>
                  <View style={styles.iosPickerHeader}>
                    <Text style={styles.iosPickerTitle}>
                      {timePickerTarget === 'in'
                        ? 'Select Punch-In Time'
                        : 'Select Punch-Out Time'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        if (timePickerTarget === 'in') setCorrPunchInDate(iosTempTime);
                        else setCorrPunchOutDate(iosTempTime);
                        setTimePickerTarget(null);
                      }}
                    >
                      <Text style={styles.iosPickerDone}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={iosTempTime}
                    mode="time"
                    display="spinner"
                    onValueChange={(_, selectedTime) => {
                      setIosTempTime(selectedTime);
                    }}
                  />
                </View>
              )}

              <Text style={styles.inputLabel}>Reason *</Text>
              <TextInput
                style={[styles.input, { height: 84, textAlignVertical: 'top' }]}
                multiline
                placeholder="Explain why a correction is needed..."
                placeholderTextColor="#94A3B8"
                value={corrReason}
                onChangeText={setCorrReason}
                onFocus={() => {
                  setTimePickerTarget(null);
                  setTimeout(() => {
                    corrScrollRef.current?.scrollToEnd({ animated: true });
                  }, 150);
                }}
              />

              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalCancelBtn]}
                  onPress={() => {
                    setTimePickerTarget(null);
                    setCorrectionModalVisible(false);
                  }}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.btnPrimary]}
                  onPress={handleSubmitCorrection}
                >
                  <Text style={styles.btnText}>Submit</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>

          {showCorrCalendar && (
            <TouchableOpacity
              style={styles.inlineCalendarOverlay}
              activeOpacity={1}
              onPress={() => setShowCorrCalendar(false)}
            >
              <CalendarPickerCard
                visible={showCorrCalendar}
                selectedDate={corrDateObj}
                title="Select Attendance Date"
                onSelect={(date) => setCorrDateObj(date)}
                onClose={() => setShowCorrCalendar(false)}
              />
            </TouchableOpacity>
          )}
        </KeyboardAvoidingView>
      </Modal>

      {Platform.OS === 'android' && timePickerTarget && (
        <DateTimePicker
          value={getDefaultPickerTime(timePickerTarget)}
          mode="time"
          is24Hour={false}
          display="default"
          onValueChange={(_, selectedTime) => {
            const target = timePickerTarget;
            setTimePickerTarget(null);
            if (target === 'in') setCorrPunchInDate(selectedTime);
            else setCorrPunchOutDate(selectedTime);
          }}
          onDismiss={() => setTimePickerTarget(null)}
        />
      )}

      {/* Loading Modal */}
      <Modal visible={loading} transparent animationType="fade">
        <View style={styles.loaderBackdrop}>
          <View style={styles.loaderCard}>
            <ActivityIndicator size="large" color="#0B3B75" />
            <Text style={styles.loaderText}>Processing attendance...</Text>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0B3B75',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 72,
  },
  backText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  headerPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  headerPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  container: { flex: 1 },
  contentContainer: { padding: 14, paddingBottom: 24 },
  infoStrip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoStripDate: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  infoStripShift: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  statusChip: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusChipText: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  punchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  punchTile: {
    flex: 1,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  punchInActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#1D4ED8',
  },
  punchOutActive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
  },
  punchTileDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  punchTileDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    opacity: 0.72,
  },
  punchThumb: {
    width: 60,
    height: 60,
    borderRadius: 10,
    marginBottom: 8,
  },
  punchTileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  punchTileTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  punchTileTitleMuted: {
    color: '#94A3B8',
  },
  punchTileMeta: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
  },
  workStatusBtn: {
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  workStatusDoneBtn: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  workStatusBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  workStatusDoneText: {
    color: '#15803D',
  },
  btnRow: {
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  btnPrimary: { backgroundColor: '#0B3B75' },
  btnSecondary: { backgroundColor: '#1E6FD9' },
  btnWarning: { backgroundColor: '#D97706' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  helperText: { fontSize: 12, color: '#64748B', marginBottom: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'center', padding: 20 },
  modalBackdropKAV: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)' },
  inlineCalendarOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 20,
  },
  modalScrollContent: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  titleIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', flex: 1 },
  modeBtn: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  modeSubText: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    marginTop: 1,
  },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 11,
    marginBottom: 12,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
  },
  inputInner: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  pickerField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 11,
    marginBottom: 12,
    backgroundColor: '#F8FAFC',
  },
  pickerFieldText: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  pickerFieldPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: '#94A3B8',
  },
  clearTimeText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '700',
    paddingLeft: 4,
  },
  iosPickerBox: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    marginBottom: 12,
    overflow: 'hidden',
  },
  iosPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  iosPickerTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  iosPickerDone: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0B3B75',
  },
  twoColInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelBtn: {
    backgroundColor: '#E2E8F0',
  },
  modalCancelText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 14,
  },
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
});
