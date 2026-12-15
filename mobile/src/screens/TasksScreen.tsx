import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { api } from '../api/client';

export const TasksScreen: React.FC = () => {
  const [tasks, setTasks] = useState<any[]>([]);

  const load = async () => {
    const { data } = await api.get('/tasks/my');
    setTasks(data);
  };

  useEffect(() => {
    load().catch(console.error);
  }, []);

  const markComplete = async (id: string) => {
    await api.patch(`/tasks/${id}/status`, { status: 'COMPLETED' });
    load();
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>My Assigned Tasks</Text>
      {tasks.length === 0 ? (
        <Text style={{ color: '#64748B' }}>No tasks assigned.</Text>
      ) : (
        tasks.map((t) => (
          <View key={t.id} style={styles.card}>
            <Text style={styles.code}>{t.taskNumber} • {t.priority}</Text>
            <Text style={styles.title}>{t.title}</Text>
            <Text style={styles.status}>Status: {t.status}</Text>
            {t.status !== 'COMPLETED' && (
              <TouchableOpacity style={styles.btn} onPress={() => markComplete(t.id)}>
                <Text style={styles.btnText}>Mark Completed</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9', padding: 16 },
  heading: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: '#0F172A' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 12 },
  code: { fontSize: 12, color: '#1E6FD9', fontWeight: '600' },
  title: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginVertical: 4 },
  status: { fontSize: 13, color: '#475569', marginBottom: 8 },
  btn: { backgroundColor: '#059669', borderRadius: 8, paddingVertical: 8, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 13 },
});
