import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Alert } from 'react-native';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const LoginScreen: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { setSession } = useAuth();

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      Alert.alert('Missing Info', 'Please enter your login email (employeename@rpc.com) and password.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/login', { identifier: identifier.trim(), password });
      await setSession(data.accessToken, data.user);
    } catch (err: any) {
      const rawMessage =
        err.response?.data?.message ||
        (err.request
          ? `Cannot reach server at ${api.defaults.baseURL}. Make sure your phone and computer are on the same Wi-Fi network.`
          : err.message) ||
        'Invalid credentials';
      const message = Array.isArray(rawMessage) ? rawMessage.join('\n') : String(rawMessage);
      Alert.alert('Login Failed', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Image source={require('../assets/RPCLogo.jpg')} style={styles.logo} resizeMode="contain" />
        <Text style={styles.title}>RPC Orbit</Text>
        <Text style={styles.subtitle}>R P Consultants &amp; Services</Text>

        <TextInput
          style={styles.input}
          placeholder="employeename@rpc.com or EMP-001"
          autoCapitalize="none"
          value={identifier}
          onChangeText={setIdentifier}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={submitting}>
          <Text style={styles.buttonText}>{submitting ? 'Signing in...' : 'Sign In'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: '#F1F5F9' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, elevation: 3 },
  logo: { width: 88, height: 88, alignSelf: 'center', marginBottom: 12 },
  title: { fontSize: 24, fontWeight: '700', color: '#0B3B75', textAlign: 'center' },
  subtitle: { fontSize: 13, color: '#64748B', textAlign: 'center', marginBottom: 24 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    fontSize: 14,
  },
  button: { backgroundColor: '#0B3B75', borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 16 },
});
