import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const BRAND_BLUE = '#0B3B75';

const KeyIcon: React.FC<{ color?: string }> = ({ color = '#64748B' }) => (
  <View style={iconStyles.box22}>
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        transform: [{ rotate: '-45deg' }],
      }}
    >
      <View
        style={{
          width: 8.5,
          height: 8.5,
          borderRadius: 4.25,
          borderWidth: 1.7,
          borderColor: color,
        }}
      />
      <View style={{ width: 9.5, height: 1.7, backgroundColor: color, marginLeft: -0.5 }} />
      <View
        style={{
          position: 'absolute',
          right: 1.5,
          top: 4.2,
          width: 1.7,
          height: 3.5,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: 4.5,
          top: 4.2,
          width: 1.7,
          height: 2.6,
          backgroundColor: color,
        }}
      />
    </View>
  </View>
);

const EyeIcon: React.FC<{ hidden: boolean; color?: string }> = ({
  hidden,
  color = '#64748B',
}) => (
  <View style={iconStyles.box24}>
    <View
      style={{
        width: 14,
        height: 14,
        borderTopLeftRadius: 11,
        borderBottomRightRadius: 11,
        borderTopRightRadius: 2,
        borderBottomLeftRadius: 2,
        borderWidth: 1.6,
        borderColor: color,
        transform: [{ rotate: '45deg' }, { scaleX: 1.05 }, { scaleY: 1.05 }],
      }}
    />
    <View
      style={{
        position: 'absolute',
        width: 5.5,
        height: 5.5,
        borderRadius: 2.75,
        borderWidth: 1.6,
        borderColor: color,
        backgroundColor: '#FFFFFF',
      }}
    />
    {hidden && (
      <View
        style={{
          position: 'absolute',
          width: 21,
          height: 3.6,
          backgroundColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ rotate: '45deg' }],
        }}
      >
        <View
          style={{
            width: 21,
            height: 1.7,
            backgroundColor: color,
            borderRadius: 1,
          }}
        />
      </View>
    )}
  </View>
);

export const SetPasswordScreen: React.FC = () => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { user, setSession, logout } = useAuth();
  const insets = useSafeAreaInsets();

  const handleSubmit = async () => {
    if (!newPassword || !confirmPassword) {
      Alert.alert('Missing Info', 'Please enter and confirm your new password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Password Mismatch', 'New password and confirm password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/set-password', {
        newPassword,
        confirmPassword,
      });
      await setSession(data.accessToken, data.user);
    } catch (err: any) {
      const rawMessage =
        err.response?.data?.message || err.message || 'Failed to set password';
      const message = Array.isArray(rawMessage)
        ? rawMessage.join('\n')
        : String(rawMessage);
      Alert.alert('Set Password Failed', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.root, { paddingBottom: Math.max(insets.bottom, 22) }]}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.header, { paddingTop: Math.max(insets.top, 20) + 26 }]}>
            <View style={styles.logoOuter}>
              <View style={styles.logoInner}>
                <Image
                  source={require('../assets/RPCLogo.jpg')}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </View>
            </View>
            <Text style={styles.brandTitle}>RPC Orbit</Text>
            <Text style={styles.brandSubtitle}>
              First-Time Security Setup
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.welcomeTitle}>Set Password</Text>
            <Text style={styles.welcomeSubtitle}>
              Hi {user?.fullName || 'there'}, please set a new password to replace your default password.
            </Text>

            <Text style={styles.label}>New Password</Text>
            <View style={styles.inputWrapper}>
              <KeyIcon color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="Enter new password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showNewPassword}
                autoCapitalize="none"
                autoCorrect={false}
                value={newPassword}
                onChangeText={setNewPassword}
                returnKeyType="next"
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowNewPassword((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel={showNewPassword ? 'Hide password' : 'Show password'}
              >
                <EyeIcon hidden={!showNewPassword} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, styles.secondLabel]}>Confirm Password</Text>
            <View style={styles.inputWrapper}>
              <KeyIcon color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="Re-enter new password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowConfirmPassword((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                <EyeIcon hidden={!showConfirmPassword} color="#64748B" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, submitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Save Password & Continue</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={logout}
              disabled={submitting}
              activeOpacity={0.75}
            >
              <Text style={styles.logoutButtonText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const iconStyles = StyleSheet.create({
  box22: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box24: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    backgroundColor: BRAND_BLUE,
  },
  scrollContent: { flexGrow: 1 },
  header: {
    paddingHorizontal: 26,
    paddingBottom: 32,
  },
  logoOuter: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  logoInner: {
    width: 58,
    height: 58,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: { width: 50, height: 50 },
  brandTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    marginTop: 8,
    fontSize: 14.5,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '400',
  },
  card: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    paddingHorizontal: 24,
    paddingTop: 34,
    paddingBottom: 32,
  },
  welcomeTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
    letterSpacing: -0.4,
  },
  welcomeSubtitle: {
    marginTop: 6,
    fontSize: 14,
    color: '#64748B',
    fontWeight: '400',
    lineHeight: 20,
  },
  label: {
    marginTop: 24,
    marginBottom: 10,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#475569',
  },
  secondLabel: {
    marginTop: 18,
  },
  inputWrapper: {
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  input: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
    fontSize: 15,
    color: '#0F172A',
  },
  eyeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  primaryButton: {
    marginTop: 26,
    height: 54,
    borderRadius: 27,
    backgroundColor: BRAND_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.75 },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  logoutButton: {
    marginTop: 16,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButtonText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
});
