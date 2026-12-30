import React, { useCallback } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';

const BRAND_BLUE = '#0B3B75';

const getInitials = (name?: string | null) => {
  if (!name?.trim()) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatRole = (role?: string | null) => {
  if (!role?.trim()) return 'Employee';
  return role
    .trim()
    .toLowerCase()
    .split(/[_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const formatShiftTime = (value?: string | null) => {
  if (!value?.trim()) return null;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return value.trim();
  const hours24 = Number(match[1]);
  const minutes = match[2];
  if (Number.isNaN(hours24) || hours24 < 0 || hours24 > 23) return value.trim();
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${period}`;
};

const BadgeIcon: React.FC<{ color?: string }> = ({ color = '#1D4ED8' }) => (
  <View style={iconStyles.box}>
    <View style={[iconStyles.idCard, { borderColor: color }]}>
      <View style={[iconStyles.idHead, { backgroundColor: color }]} />
      <View style={[iconStyles.idLine, { backgroundColor: color }]} />
    </View>
  </View>
);

const MailIcon: React.FC<{ color?: string }> = ({ color = '#1D4ED8' }) => (
  <View style={iconStyles.box}>
    <View style={[iconStyles.mailOuter, { borderColor: color }]}>
      <View style={[iconStyles.mailFlap, { borderColor: color }]} />
    </View>
  </View>
);

const BuildingIcon: React.FC<{ color?: string }> = ({ color = '#1D4ED8' }) => (
  <View style={iconStyles.box}>
    <View style={[iconStyles.buildingBody, { borderColor: color }]}>
      <View style={iconStyles.buildingRow}>
        <View style={[iconStyles.windowDot, { backgroundColor: color }]} />
        <View style={[iconStyles.windowDot, { backgroundColor: color }]} />
      </View>
      <View style={iconStyles.buildingRow}>
        <View style={[iconStyles.windowDot, { backgroundColor: color }]} />
        <View style={[iconStyles.windowDot, { backgroundColor: color }]} />
      </View>
    </View>
  </View>
);

const BriefcaseIcon: React.FC<{ color?: string }> = ({ color = '#1D4ED8' }) => (
  <View style={iconStyles.box}>
    <View style={[iconStyles.briefcaseHandle, { borderColor: color }]} />
    <View style={[iconStyles.briefcaseBody, { borderColor: color }]} />
  </View>
);

const ShieldIcon: React.FC<{ color?: string }> = ({ color = '#1D4ED8' }) => (
  <View style={iconStyles.box}>
    <View style={[iconStyles.shieldOuter, { borderColor: color }]}>
      <View style={[iconStyles.shieldDot, { backgroundColor: color }]} />
    </View>
  </View>
);

const ClockIcon: React.FC<{ color?: string }> = ({ color = '#1D4ED8' }) => (
  <View style={iconStyles.box}>
    <View style={[iconStyles.clockFace, { borderColor: color }]}>
      <View style={[iconStyles.clockHandVert, { backgroundColor: color }]} />
      <View style={[iconStyles.clockHandHoriz, { backgroundColor: color }]} />
    </View>
  </View>
);

const LogoutIcon: React.FC<{ color?: string }> = ({ color = '#FFFFFF' }) => (
  <View style={iconStyles.box16}>
    <View style={[iconStyles.logoutDoor, { borderColor: color }]} />
    <View style={[iconStyles.logoutArrowShaft, { backgroundColor: color }]} />
    <View style={[iconStyles.logoutArrowHead, { borderColor: color }]} />
  </View>
);

const LockIcon: React.FC<{ color?: string }> = ({ color = '#1D4ED8' }) => (
  <View style={iconStyles.box}>
    <View style={[iconStyles.lockShackle, { borderColor: color }]} />
    <View style={[iconStyles.lockBody, { borderColor: color }]}>
      <View style={[iconStyles.lockDot, { backgroundColor: color }]} />
    </View>
  </View>
);

interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  isLast?: boolean;
  muted?: boolean;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon, label, value, isLast, muted }) => (
  <View style={[styles.infoRow, !isLast && styles.infoRowBorder]}>
    <View style={styles.infoIconWrap}>{icon}</View>
    <View style={styles.infoTextWrap}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text
        style={[styles.infoValue, muted && styles.infoValueMuted]}
        numberOfLines={1}
        ellipsizeMode="tail"
      >
        {value}
      </Text>
    </View>
  </View>
);

export const ProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const initials = getInitials(user?.fullName);
  const roleLabel = formatRole(user?.role);
  const formattedStart = formatShiftTime(user?.shiftStartTime);
  const formattedEnd = formatShiftTime(user?.shiftEndTime);
  const shiftLabel =
    formattedStart && formattedEnd
      ? `${formattedStart} – ${formattedEnd}`
      : formattedStart || formattedEnd || 'Standard Shift';

  const handleLogoutPress = useCallback(() => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of RPC Orbit?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: logout },
      ],
    );
  }, [logout]);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 20 }}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Top Navy Hero Banner */}
        <View style={[styles.heroBanner, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
          <View style={styles.heroBlobLarge} />
          <View style={styles.heroBlobSmall} />

          {/* Top Bar with Title + Sign Out on Top */}
          <View style={styles.topBar}>
            <Text style={styles.screenTitle}>Profile</Text>
            <TouchableOpacity
              style={styles.logoutPill}
              onPress={handleLogoutPress}
              activeOpacity={0.75}
            >
              <LogoutIcon color="#FFFFFF" />
              <Text style={styles.logoutPillText}>Sign Out</Text>
            </TouchableOpacity>
          </View>

          {/* Employee Identity */}
          <View style={styles.identityRow}>
            <View style={styles.avatarRing}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            </View>

            <View style={styles.identityTextWrap}>
              <Text style={styles.fullName} numberOfLines={2}>
                {user?.fullName || 'Employee'}
              </Text>
              <Text style={styles.designationText} numberOfLines={1}>
                {user?.designation || roleLabel}
              </Text>
              <View style={styles.heroBadgesRow}>
                <View style={styles.idPill}>
                  <Text style={styles.idPillText}>
                    ID: {user?.employeeCode || '—'}
                  </Text>
                </View>
                <View style={styles.rolePill}>
                  <View style={styles.activeDot} />
                  <Text style={styles.rolePillText}>{roleLabel}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Body Content */}
        <View style={styles.body}>
          {/* Quick Overview 2-Column Cards */}
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <View style={styles.summaryIconBox}>
                <BuildingIcon />
              </View>
              <Text style={styles.summaryLabel}>Department</Text>
              <Text
                style={[styles.summaryValue, !user?.department && styles.infoValueMuted]}
                numberOfLines={1}
              >
                {user?.department || 'Not assigned'}
              </Text>
            </View>

            <View style={styles.summaryCard}>
              <View style={styles.summaryIconBox}>
                <ClockIcon />
              </View>
              <Text style={styles.summaryLabel}>Shift Hours</Text>
              <Text
                style={[
                  styles.summaryValue,
                  !formattedStart && !formattedEnd && styles.infoValueMuted,
                ]}
                numberOfLines={1}
              >
                {shiftLabel}
              </Text>
            </View>
          </View>

          {/* Employee Information */}
          <Text style={styles.sectionHeader}>EMPLOYEE INFORMATION</Text>
          <View style={styles.card}>
            <InfoRow
              icon={<BadgeIcon />}
              label="Employee ID"
              value={user?.employeeCode || 'Not assigned'}
              muted={!user?.employeeCode}
            />
            <InfoRow
              icon={<MailIcon />}
              label="Work Email"
              value={user?.loginEmail || 'Not available'}
              muted={!user?.loginEmail}
            />
            <InfoRow
              icon={<BriefcaseIcon />}
              label="Designation"
              value={user?.designation || 'Not assigned'}
              muted={!user?.designation}
            />
            <InfoRow
              icon={<BuildingIcon />}
              label="Department"
              value={user?.department || 'Not assigned'}
              muted={!user?.department}
            />
            <InfoRow
              icon={<ShieldIcon />}
              label="Access Role"
              value={roleLabel}
              isLast
            />
          </View>

          {/* Account & Security */}
          <Text style={styles.sectionHeader}>ACCOUNT & SECURITY</Text>
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.actionRow}
              onPress={() => navigation.navigate('ChangePassword')}
              activeOpacity={0.7}
            >
              <View style={styles.infoIconWrap}>
                <LockIcon />
              </View>
              <View style={styles.infoTextWrap}>
                <Text style={styles.actionTitle}>Change Password</Text>
                <Text style={styles.infoLabel}>Update your login password</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerText}>RPC Orbit Employee Portal</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const iconStyles = StyleSheet.create({
  box: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  box16: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idCard: {
    width: 17,
    height: 13,
    borderWidth: 1.6,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  idHead: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  idLine: {
    width: 9,
    height: 1.6,
    borderRadius: 1,
  },
  mailOuter: {
    width: 17,
    height: 12.5,
    borderWidth: 1.6,
    borderRadius: 2.5,
    overflow: 'hidden',
    alignItems: 'center',
  },
  mailFlap: {
    width: 11,
    height: 11,
    borderRightWidth: 1.6,
    borderBottomWidth: 1.6,
    transform: [{ translateY: -5.5 }, { rotate: '45deg' }],
  },
  buildingBody: {
    width: 14,
    height: 16,
    borderWidth: 1.6,
    borderRadius: 2.5,
    justifyContent: 'space-evenly',
    paddingHorizontal: 2.5,
    paddingVertical: 2,
  },
  buildingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  windowDot: {
    width: 2.5,
    height: 2.5,
    borderRadius: 0.5,
  },
  briefcaseHandle: {
    width: 7,
    height: 3.5,
    borderWidth: 1.6,
    borderBottomWidth: 0,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
    marginBottom: -1,
  },
  briefcaseBody: {
    width: 16,
    height: 11,
    borderWidth: 1.6,
    borderRadius: 2.5,
  },
  shieldOuter: {
    width: 14,
    height: 16,
    borderWidth: 1.6,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  clockFace: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 1.6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockHandVert: {
    position: 'absolute',
    top: 3,
    width: 1.6,
    height: 4.8,
    borderRadius: 1,
  },
  clockHandHoriz: {
    position: 'absolute',
    right: 3,
    width: 4.2,
    height: 1.6,
    borderRadius: 1,
  },
  logoutDoor: {
    position: 'absolute',
    left: 1.5,
    width: 7.5,
    height: 12,
    borderWidth: 1.6,
    borderRightWidth: 0,
    borderTopLeftRadius: 2,
    borderBottomLeftRadius: 2,
  },
  logoutArrowShaft: {
    position: 'absolute',
    right: 2.5,
    width: 7.5,
    height: 1.6,
    borderRadius: 1,
  },
  logoutArrowHead: {
    position: 'absolute',
    right: 2,
    width: 5,
    height: 5,
    borderTopWidth: 1.6,
    borderRightWidth: 1.6,
    transform: [{ rotate: '45deg' }],
  },
  lockShackle: {
    width: 9,
    height: 6,
    borderWidth: 1.6,
    borderBottomWidth: 0,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    marginBottom: -1,
  },
  lockBody: {
    width: 14,
    height: 10.5,
    borderWidth: 1.6,
    borderRadius: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  container: {
    flex: 1,
  },
  heroBanner: {
    backgroundColor: BRAND_BLUE,
    paddingHorizontal: 18,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  heroBlobLarge: {
    position: 'absolute',
    right: -30,
    top: -20,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  heroBlobSmall: {
    position: 'absolute',
    left: -25,
    bottom: -35,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  logoutPillText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarRing: {
    width: 70,
    height: 70,
    borderRadius: 35,
    padding: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: BRAND_BLUE,
    letterSpacing: 0.5,
  },
  identityTextWrap: {
    flex: 1,
  },
  fullName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 25,
  },
  designationText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#DBEAFE',
    marginTop: 2,
  },
  heroBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  idPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  idPillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#34D399',
  },
  rolePillText: {
    color: '#ECFDF5',
    fontSize: 11.5,
    fontWeight: '600',
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  summaryLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  sectionHeader: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.8,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 16,
    marginBottom: 18,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  infoRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextWrap: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  infoValueMuted: {
    color: '#94A3B8',
    fontWeight: '500',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  actionTitle: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 2,
  },
  chevron: {
    fontSize: 22,
    color: '#94A3B8',
    fontWeight: '500',
    marginLeft: 4,
  },
  footerText: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 4,
  },
});
