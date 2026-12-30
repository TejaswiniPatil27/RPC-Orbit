import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';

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

export const ChangePasswordScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Missing Info', 'Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Password Mismatch', 'New password and confirm password do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      Alert.alert('Invalid Password', 'New password must be different from your current password.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      Alert.alert('Success', 'Your password has been updated successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      const rawMessage =
        err.response?.data?.message || err.message || 'Failed to update password';
      const message = Array.isArray(rawMessage)
        ? rawMessage.join('\n')
        : String(rawMessage);
      Alert.alert('Change Password Failed', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.75}
        >
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Change Password</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.body}
          contentContainerStyle={{
            padding: 16,
            paddingBottom: Math.max(insets.bottom, 16) + 24,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <Text style={styles.subtitle}>
              Enter your current password and choose a new password for your account.
            </Text>

            <Text style={styles.label}>Current Password</Text>
            <View style={styles.inputWrapper}>
              <KeyIcon color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="Enter current password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showCurrent}
                autoCapitalize="none"
                autoCorrect={false}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                returnKeyType="next"
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowCurrent((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <EyeIcon hidden={!showCurrent} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>New Password</Text>
            <View style={styles.inputWrapper}>
              <KeyIcon color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="Enter new password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showNew}
                autoCapitalize="none"
                autoCorrect={false}
                value={newPassword}
                onChangeText={setNewPassword}
                returnKeyType="next"
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowNew((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <EyeIcon hidden={!showNew} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Confirm New Password</Text>
            <View style={styles.inputWrapper}>
              <KeyIcon color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="Re-enter new password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showConfirm}
                autoCapitalize="none"
                autoCorrect={false}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowConfirm((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <EyeIcon hidden={!showConfirm} color="#64748B" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitButtonText}>Update Password</Text>
              )}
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
    backgroundColor: '#F1F5F9',
  },
  header: {
    backgroundColor: BRAND_BLUE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  backButton: {
    paddingVertical: 6,
    paddingRight: 10,
  },
  backText: {
    color: '#DBEAFE',
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 56,
  },
  body: {
    flex: 1,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
  },
  subtitle: {
    fontSize: 13.5,
    color: '#64748B',
    lineHeight: 20,
    marginBottom: 4,
  },
  label: {
    marginTop: 18,
    marginBottom: 8,
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  inputWrapper: {
    height: 50,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
    fontSize: 15,
    color: '#0F172A',
  },
  eyeButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButton: {
    marginTop: 26,
    height: 50,
    borderRadius: 14,
    backgroundColor: BRAND_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.75,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
});
