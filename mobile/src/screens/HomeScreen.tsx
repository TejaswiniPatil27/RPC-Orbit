import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import * as Location from 'expo-location';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const HomeScreen: React.FC = () => {
  const { user } = useAuth();
  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [workModalVisible, setWorkModalVisible] = useState(false);
  const [workSummary, setWorkSummary] = useState('');
  const [tasksCompleted, setTasksCompleted] = useState('');
  const [correctionModalVisible, setCorrectionModalVisible] = useState(false);
  const [corrDate, setCorrDate] = useState(new Date().toISOString().slice(0, 10));
  const [corrPunchIn, setCorrPunchIn] = useState('');
  const [corrPunchOut, setCorrPunchOut] = useState('');
  const [corrReason, setCorrReason] = useState('');
  const [loading, setLoading] = useState(false);

  const loadToday = async () => {
    try {
      const { data } = await api.get('/attendance/today');
      setTodayRecord(data.record);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadToday();
  }, []);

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

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerCard}>
        <Text style={styles.greeting}>Welcome, {user?.fullName}</Text>
        <Text style={styles.meta}>
          {user?.employeeCode} • {user?.department || 'RPC'} • Shift {user?.shiftStartTime || '10:00'}–{user?.shiftEndTime || '18:30'}
        </Text>
      </View>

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
              Daily Work Status: {todayRecord.dailyWorkStatusSubmitted ? 'Submitted ✓' : 'Pending (Required before Punch-Out)'}
            </Text>

            {!todayRecord.dailyWorkStatusSubmitted && (
              <TouchableOpacity
                style={[styles.btn, styles.btnWarning]}
                onPress={() => setWorkModalVisible(true)}
              >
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
  container: { flex: 1, backgroundColor: '#F1F5F9', padding: 16 },
  headerCard: { backgroundColor: '#0B3B75', borderRadius: 14, padding: 18, marginBottom: 16 },
  greeting: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  meta: { color: '#CBD5E1', fontSize: 12, marginTop: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 18, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  btnGroup: { gap: 10 },
  btn: { borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  btnPrimary: { backgroundColor: '#0B3B75' },
  btnSecondary: { backgroundColor: '#1E6FD9' },
  btnWarning: { backgroundColor: '#D97706' },
  btnDanger: { backgroundColor: '#DC2626' },
  btnDisabled: { opacity: 0.65 },
  btnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  statusBox: { gap: 6 },
  statusLine: { fontSize: 14, color: '#334155' },
  helperText: { fontSize: 13, color: '#64748B', marginBottom: 8 },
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
