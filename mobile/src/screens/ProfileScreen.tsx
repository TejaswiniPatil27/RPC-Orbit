import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.fullName}</Text>
        <Text style={styles.row}>Employee ID: {user?.employeeCode}</Text>
        <Text style={styles.row}>Login Email: {user?.loginEmail}</Text>
        <Text style={styles.row}>Role: {user?.role}</Text>
        <Text style={styles.row}>Department: {user?.department || '-'}</Text>
        <Text style={styles.row}>Designation: {user?.designation || '-'}</Text>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9', padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 20, marginBottom: 20 },
  name: { fontSize: 20, fontWeight: '700', color: '#0B3B75', marginBottom: 12 },
  row: { fontSize: 14, color: '#334155', marginBottom: 6 },
  logoutBtn: { backgroundColor: '#DC2626', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  logoutText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
});
