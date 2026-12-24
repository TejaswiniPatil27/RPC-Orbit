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

/**
 * Resolution-independent envelope icon built with native View primitives.
 */
const MailIcon: React.FC<{ color?: string }> = ({ color = '#64748B' }) => (
  <View style={iconStyles.box22}>
    <View
      style={{
        width: 19,
        height: 14,
        borderWidth: 1.6,
        borderColor: color,
        borderRadius: 3,
        overflow: 'hidden',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: 13,
          height: 13,
          borderRightWidth: 1.6,
          borderBottomWidth: 1.6,
          borderColor: color,
          transform: [{ translateY: -6.5 }, { rotate: '45deg' }],
        }}
      />
    </View>
  </View>
);

/**
 * Resolution-independent diagonal key icon built with native View primitives.
 */
const KeyIcon: React.FC<{ color?: string }> = ({ color = '#64748B' }) => (
  <View style={iconStyles.box22}>
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        transform: [{ rotate: '-45deg' }],
      }}
    >
      {/* Key bow (ring) */}
      <View
        style={{
          width: 8.5,
          height: 8.5,
          borderRadius: 4.25,
          borderWidth: 1.7,
          borderColor: color,
        }}
      />
      {/* Key shaft + teeth */}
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

/**
 * Resolution-independent eye / eye-off icon built with native View primitives.
 */
const EyeIcon: React.FC<{ hidden: boolean; color?: string }> = ({
  hidden,
  color = '#64748B',
}) => (
  <View style={iconStyles.box24}>
    {/* Almond-shaped eye contour */}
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
    {/* Pupil */}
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
    {/* Diagonal slash with white halo when password is hidden */}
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

export const LoginScreen: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { setSession } = useAuth();
  const insets = useSafeAreaInsets();

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      Alert.alert(
        'Missing Info',
        'Please enter your login email (employeename@rpc.com) and password.',
      );
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/login', {
        identifier: identifier.trim(),
        password,
      });
      await setSession(data.accessToken, data.user);
    } catch (err: any) {
      const rawMessage =
        err.response?.data?.message ||
        (err.request
          ? `Cannot reach server at ${api.defaults.baseURL}. Make sure your phone and computer are on the same Wi-Fi network.`
          : err.message) ||
        'Invalid credentials';
      const message = Array.isArray(rawMessage)
        ? rawMessage.join('\n')
        : String(rawMessage);
      Alert.alert('Login Failed', message);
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
          {/* Top Blue Header */}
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
              R.P Consultants (I) Pvt. Ltd.
            </Text>
          </View>

          {/* Rounded White Card */}
          <View style={styles.card}>
            <Text style={styles.welcomeTitle}>Welcome back</Text>
            <Text style={styles.welcomeSubtitle}>Sign in to continue</Text>

            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrapper}>
              <MailIcon color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="you@company.com"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={identifier}
                onChangeText={setIdentifier}
                returnKeyType="next"
              />
            </View>

            <Text style={[styles.label, styles.passwordLabel]}>Password</Text>
            <View style={styles.inputWrapper}>
              <KeyIcon color="#64748B" />
              <TextInput
                style={styles.input}
                placeholder="*************"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                value={password}
                onChangeText={setPassword}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <TouchableOpacity
                style={styles.eyeButton}
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <EyeIcon hidden={!showPassword} color="#64748B" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.loginButton, submitting && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.loginButtonText}>Login</Text>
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
  flex: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: BRAND_BLUE,
  },
  scrollContent: {
    flexGrow: 1,
  },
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
  logo: {
    width: 50,
    height: 50,
  },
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
  },
  label: {
    marginTop: 24,
    marginBottom: 10,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#475569',
  },
  passwordLabel: {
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
  loginButton: {
    marginTop: 26,
    height: 54,
    borderRadius: 27,
    backgroundColor: BRAND_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonDisabled: {
    opacity: 0.75,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
