import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { api } from '../api/client';

export const LeaveScreen: React.FC = () => {
  const [balance, setBalance] = useState<any>(null);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalDays, setTotalDays] = useState('1');
  const [reason, setReason] = useState('');
  const [isSickLeave, setIsSickLeave] = useState(false);

  const load = async () => {
    const [bRes, lRes] = await Promise.all([api.get('/leaves/balance'), api.get('/leaves/my')]);
    setBalance(bRes.data);
    setLeaves(lRes.data);
  };

  useEffect(() => {
    load().catch(console.error);
  }, []);

  const applyLeave = async () => {
    if (!startDate || !endDate || !reason.trim()) {
      Alert.alert('Missing Info', 'Enter start date, end date (YYYY-MM-DD), and reason.');
      return;
    }
    try {
      await api.post('/leaves/apply', {
        leaveType: 'PAID',
        startDate,
        endDate,
        totalDays: Number(totalDays),
        isSickLeave,
        reason,
      });
      Alert.alert('Applied', 'Leave application submitted for approval.');
      setReason('');
      load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to apply leave');
    }
  };

  return (
    <ScrollView style={styles.container}>
      {balance && (
        <View style={styles.balanceCard}>
          <Text style={styles.balanceTitle}>Paid Leave Balance</Text>
          <Text style={styles.balanceNum}>
            {balance.remainingPaid} / {balance.annualPaidQuota} Days Remaining
          </Text>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.title}>Apply for Leave</Text>
        <TextInput style={styles.input} placeholder="Start Date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} />
        <TextInput style={styles.input} placeholder="End Date (YYYY-MM-DD)" value={endDate} onChangeText={setEndDate} />
        <TextInput style={styles.input} placeholder="Total Days" keyboardType="numeric" value={totalDays} onChangeText={setTotalDays} />
        <TouchableOpacity
          style={styles.toggleRow}
          onPress={() => setIsSickLeave(!isSickLeave)}
        >
          <Text style={{ fontSize: 13, color: '#334155' }}>
            Sick Leave (2+ days requires medical cert): {isSickLeave ? 'YES' : 'NO'}
          </Text>
        </TouchableOpacity>
        <TextInput style={styles.input} placeholder="Reason" value={reason} onChangeText={setReason} />
        <TouchableOpacity style={styles.btn} onPress={applyLeave}>
          <Text style={styles.btnText}>Submit Leave Request</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>My Leave History</Text>
        {leaves.map((l) => (
          <View key={l.id} style={styles.item}>
            <Text style={{ fontWeight: '600' }}>
              {l.leaveType} ({l.totalDays}d) — {l.status}
            </Text>
            <Text style={{ fontSize: 12, color: '#64748B' }}>
              {l.startDate.slice(0, 10)} to {l.endDate.slice(0, 10)}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9', padding: 16 },
  balanceCard: { backgroundColor: '#0B3B75', borderRadius: 14, padding: 16, marginBottom: 16 },
  balanceTitle: { color: '#CBD5E1', fontSize: 12 },
  balanceNum: { color: '#FFFFFF', fontSize: 22, fontWeight: '700', marginTop: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, marginBottom: 16 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 12, color: '#0F172A' },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 10 },
  toggleRow: { paddingVertical: 8, marginBottom: 8 },
  btn: { backgroundColor: '#0B3B75', borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '600' },
  item: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
});
