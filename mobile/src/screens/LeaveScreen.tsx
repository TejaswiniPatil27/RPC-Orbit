import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CalendarPickerCard } from '../components/CalendarModal';

type LeaveTypeOption = 'PAID' | 'UNPAID' | 'HALF_DAY';
type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
type ActiveTab = 'my' | 'holidays' | 'approvals';
type StatusFilter = 'ALL' | LeaveStatus;

interface LeaveRuleConfig {
  annualPaidLeaveQuota: number;
  sickLeaveMedCertMinDays: number;
  enableSandwichLeaveFlag: boolean;
  halfDayHours?: number;
}

interface LeaveBalance {
  annualPaidQuota: number;
  usedPaid: number;
  remainingPaid: number;
  rules?: LeaveRuleConfig;
}

interface LeaveRequestItem {
  id: string;
  leaveType: LeaveTypeOption;
  startDate: string;
  endDate: string;
  totalDays: number;
  isSickLeave?: boolean;
  isEmergency?: boolean;
  isSandwichFlagged?: boolean;
  reason: string;
  status: LeaveStatus;
  reviewRemarks?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  employee?: {
    id: string;
    employeeCode: string;
    fullName: string;
    department?: { name: string } | null;
  };
}

interface HolidayItem {
  id: string;
  name: string;
  date: string;
  year: number;
  description?: string | null;
}

const BRAND_BLUE = '#0B3B75';
const ACCENT_BLUE = '#1D4ED8';
const MANAGER_ROLES = new Set(['SUPER_ADMIN', 'ADMIN_HR', 'MANAGEMENT']);

const LEAVE_TYPE_OPTIONS: {
  value: LeaveTypeOption;
  label: string;
  hint: string;
}[] = [
  { value: 'PAID', label: 'Paid', hint: 'Uses annual quota' },
  { value: 'UNPAID', label: 'Unpaid', hint: 'Loss of pay' },
  { value: 'HALF_DAY', label: 'Half Day', hint: '0.5 day off' },
];

const STATUS_META: Record<
  LeaveStatus,
  { label: string; bg: string; text: string; accent: string }
> = {
  PENDING: {
    label: 'Pending',
    bg: '#FEF3C7',
    text: '#B45309',
    accent: '#D97706',
  },
  APPROVED: {
    label: 'Approved',
    bg: '#DCFCE7',
    text: '#15803D',
    accent: '#16A34A',
  },
  REJECTED: {
    label: 'Rejected',
    bg: '#FEE2E2',
    text: '#B91C1C',
    accent: '#DC2626',
  },
};

const TYPE_LABELS: Record<LeaveTypeOption, string> = {
  PAID: 'Paid Leave',
  UNPAID: 'Unpaid Leave',
  HALF_DAY: 'Half Day',
};

const formatYMD = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDisplayDate = (isoOrDate: string | Date) => {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateRange = (startIso: string, endIso: string) => {
  const start = startIso.slice(0, 10);
  const end = endIso.slice(0, 10);
  if (start === end) return formatDisplayDate(startIso);
  return `${formatDisplayDate(startIso)} – ${formatDisplayDate(endIso)}`;
};

const calcInclusiveDays = (start: Date, end: Date) => {
  const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  return Math.max(1, diff);
};

const getDaysUntil = (iso: string) => {
  const target = new Date(iso);
  const now = new Date();
  const targetDay = new Date(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((targetDay.getTime() - today.getTime()) / 86400000);
};

const CalendarMiniIcon: React.FC<{ color?: string }> = ({ color = '#64748B' }) => (
  <View style={iconStyles.calBox}>
    <View style={[iconStyles.calPin, { left: 2.5, backgroundColor: color }]} />
    <View style={[iconStyles.calPin, { right: 2.5, backgroundColor: color }]} />
    <View style={[iconStyles.calBody, { borderColor: color }]}>
      <View style={[iconStyles.calHeader, { borderBottomColor: color }]} />
    </View>
  </View>
);

const PlusIcon: React.FC<{ color?: string }> = ({ color = '#FFFFFF' }) => (
  <View style={iconStyles.plusWrap}>
    <View style={[iconStyles.plusH, { backgroundColor: color }]} />
    <View style={[iconStyles.plusV, { backgroundColor: color }]} />
  </View>
);

export const LeaveScreen: React.FC = () => {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const canReview = Boolean(user?.role && MANAGER_ROLES.has(user.role));

  const [balance, setBalance] = useState<LeaveBalance | null>(null);
  const [leaves, setLeaves] = useState<LeaveRequestItem[]>([]);
  const [teamLeaves, setTeamLeaves] = useState<LeaveRequestItem[]>([]);
  const [holidays, setHolidays] = useState<HolidayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('my');
  const [myStatusFilter, setMyStatusFilter] = useState<StatusFilter>('ALL');
  const [teamStatusFilter, setTeamStatusFilter] = useState<StatusFilter>('PENDING');

  // Apply modal state
  const [applyModalVisible, setApplyModalVisible] = useState(false);
  const [leaveType, setLeaveType] = useState<LeaveTypeOption>('PAID');
  const [startDate, setStartDate] = useState<Date | null>(new Date());
  const [endDate, setEndDate] = useState<Date | null>(new Date());
  const [totalDays, setTotalDays] = useState('1');
  const [isSickLeave, setIsSickLeave] = useState(false);
  const [isEmergency, setIsEmergency] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [calendarTarget, setCalendarTarget] = useState<'start' | 'end' | null>(null);

  // Detail modal state
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequestItem | null>(null);

  // Manager review modal state
  const [reviewTarget, setReviewTarget] = useState<{
    leave: LeaveRequestItem;
    decision: 'APPROVED' | 'REJECTED';
  } | null>(null);
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const currentYear = new Date().getFullYear();

  const loadData = useCallback(async () => {
    try {
      const requests: Promise<any>[] = [
        api.get<LeaveBalance>('/leaves/balance'),
        api.get<LeaveRequestItem[]>('/leaves/my'),
        api.get<HolidayItem[]>('/leaves/holidays', { params: { year: currentYear } }),
      ];
      if (canReview) {
        requests.push(api.get<LeaveRequestItem[]>('/leaves'));
      }
      const [bRes, lRes, hRes, tRes] = await Promise.all(requests);
      setBalance(bRes.data);
      setLeaves(Array.isArray(lRes.data) ? lRes.data : []);
      setHolidays(Array.isArray(hRes.data) ? hRes.data : []);
      if (canReview && tRes) {
        setTeamLeaves(Array.isArray(tRes.data) ? tRes.data : []);
      }
    } catch (err) {
      console.error('Failed to load leave data:', err);
    } finally {
      setLoading(false);
    }
  }, [canReview, currentYear]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  }, [loadData]);

  const myCounts = useMemo(() => {
    return leaves.reduce(
      (acc, item) => {
        acc[item.status] = (acc[item.status] || 0) + 1;
        return acc;
      },
      { PENDING: 0, APPROVED: 0, REJECTED: 0 } as Record<LeaveStatus, number>,
    );
  }, [leaves]);

  const teamPendingCount = useMemo(
    () => teamLeaves.filter((l) => l.status === 'PENDING').length,
    [teamLeaves],
  );

  const filteredMyLeaves = useMemo(() => {
    if (myStatusFilter === 'ALL') return leaves;
    return leaves.filter((l) => l.status === myStatusFilter);
  }, [leaves, myStatusFilter]);

  const filteredTeamLeaves = useMemo(() => {
    if (teamStatusFilter === 'ALL') return teamLeaves;
    return teamLeaves.filter((l) => l.status === teamStatusFilter);
  }, [teamLeaves, teamStatusFilter]);

  const { upcomingHolidays, pastHolidays } = useMemo(() => {
    const upcoming: HolidayItem[] = [];
    const past: HolidayItem[] = [];
    for (const h of holidays) {
      if (getDaysUntil(h.date) >= 0) upcoming.push(h);
      else past.push(h);
    }
    return { upcomingHolidays: upcoming, pastHolidays: past };
  }, [holidays]);

  const quotaPct = useMemo(() => {
    if (!balance || balance.annualPaidQuota <= 0) return 0;
    return Math.min(100, Math.round((balance.remainingPaid / balance.annualPaidQuota) * 100));
  }, [balance]);

  const openApplyModal = () => {
    const today = new Date();
    setLeaveType('PAID');
    setStartDate(today);
    setEndDate(today);
    setTotalDays('1');
    setIsSickLeave(false);
    setIsEmergency(false);
    setReason('');
    setApplyModalVisible(true);
  };

  const handleSelectLeaveType = (nextType: LeaveTypeOption) => {
    setLeaveType(nextType);
    if (nextType === 'HALF_DAY') {
      setTotalDays('0.5');
      if (startDate) setEndDate(startDate);
    } else if (startDate && endDate) {
      setTotalDays(String(calcInclusiveDays(startDate, endDate)));
    } else {
      setTotalDays('1');
    }
  };

  const handleDatePicked = (picked: Date) => {
    if (calendarTarget === 'start') {
      setStartDate(picked);
      if (leaveType === 'HALF_DAY') {
        setEndDate(picked);
        setTotalDays('0.5');
      } else {
        const nextEnd = !endDate || endDate < picked ? picked : endDate;
        setEndDate(nextEnd);
        setTotalDays(String(calcInclusiveDays(picked, nextEnd)));
      }
    } else if (calendarTarget === 'end') {
      setEndDate(picked);
      if (startDate) {
        if (leaveType === 'HALF_DAY') {
          setTotalDays('0.5');
        } else {
          setTotalDays(String(calcInclusiveDays(startDate, picked)));
        }
      }
    }
    setCalendarTarget(null);
  };

  const parsedDays = Number(totalDays);
  const medCertMinDays = balance?.rules?.sickLeaveMedCertMinDays ?? 2;
  const showsMedCertNotice = isSickLeave && Number.isFinite(parsedDays) && parsedDays >= medCertMinDays;
  const exceedsPaidQuota =
    (leaveType === 'PAID' || leaveType === 'HALF_DAY') &&
    balance != null &&
    Number.isFinite(parsedDays) &&
    parsedDays > balance.remainingPaid;

  const submitLeave = async () => {
    if (!startDate || !endDate) {
      Alert.alert('Missing Dates', 'Please select both start and end dates.');
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Missing Reason', 'Please enter a brief reason for your leave.');
      return;
    }
    if (!Number.isFinite(parsedDays) || parsedDays <= 0) {
      Alert.alert('Invalid Duration', 'Total days must be greater than 0.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/leaves/apply', {
        leaveType,
        startDate: formatYMD(startDate),
        endDate: formatYMD(endDate),
        totalDays: parsedDays,
        isSickLeave,
        isEmergency,
        reason: reason.trim(),
      });
      setApplyModalVisible(false);
      Alert.alert('Request Submitted', 'Your leave request has been sent for approval.');
      await loadData();
    } catch (err: any) {
      Alert.alert(
        'Unable to Submit',
        err?.response?.data?.message || 'Failed to submit leave request. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const submitReview = async () => {
    if (!reviewTarget) return;
    setReviewSubmitting(true);
    try {
      await api.patch(`/leaves/${reviewTarget.leave.id}/review`, {
        status: reviewTarget.decision,
        remarks: reviewRemarks.trim(),
      });
      setReviewTarget(null);
      setReviewRemarks('');
      await loadData();
    } catch (err: any) {
      Alert.alert('Action Failed', err?.response?.data?.message || 'Could not update leave status.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const renderLeaveCard = (item: LeaveRequestItem, isTeamView = false) => {
    const statusInfo = STATUS_META[item.status] || STATUS_META.PENDING;
    return (
      <TouchableOpacity
        key={item.id}
        style={styles.leaveCard}
        activeOpacity={0.8}
        onPress={() => setSelectedLeave(item)}
      >
        <View style={[styles.cardAccentBar, { backgroundColor: statusInfo.accent }]} />
        <View style={styles.cardBody}>
          {isTeamView && item.employee && (
            <View style={styles.empHeaderRow}>
              <Text style={styles.empName}>{item.employee.fullName}</Text>
              <Text style={styles.empMeta}>
                {item.employee.employeeCode}
                {item.employee.department?.name ? ` • ${item.employee.department.name}` : ''}
              </Text>
            </View>
          )}

          <View style={styles.cardTopRow}>
            <View style={styles.badgesWrap}>
              <View style={styles.typePill}>
                <Text style={styles.typePillText}>{TYPE_LABELS[item.leaveType] || item.leaveType}</Text>
              </View>
              {item.isSickLeave && (
                <View style={[styles.flagPill, { backgroundColor: '#EFF6FF' }]}>
                  <Text style={[styles.flagPillText, { color: '#1D4ED8' }]}>Sick</Text>
                </View>
              )}
              {item.isEmergency && (
                <View style={[styles.flagPill, { backgroundColor: '#FFF1F2' }]}>
                  <Text style={[styles.flagPillText, { color: '#BE123C' }]}>Emergency</Text>
                </View>
              )}
              {item.isSandwichFlagged && (
                <View style={[styles.flagPill, { backgroundColor: '#FEF3C7' }]}>
                  <Text style={[styles.flagPillText, { color: '#B45309' }]}>Sandwich</Text>
                </View>
              )}
            </View>

            <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
              <Text style={[styles.statusBadgeText, { color: statusInfo.text }]}>
                {statusInfo.label}
              </Text>
            </View>
          </View>

          <View style={styles.dateRow}>
            <CalendarMiniIcon color="#475569" />
            <Text style={styles.dateText}>{formatDateRange(item.startDate, item.endDate)}</Text>
            <View style={styles.daysBadge}>
              <Text style={styles.daysBadgeText}>
                {item.totalDays} {item.totalDays === 1 ? 'day' : 'days'}
              </Text>
            </View>
          </View>

          {!!item.reason && (
            <Text style={styles.reasonText} numberOfLines={2}>
              {item.reason}
            </Text>
          )}

          {!!item.reviewRemarks && (
            <View style={styles.remarksStrip}>
              <Text style={styles.remarksLabel}>Remarks: </Text>
              <Text style={styles.remarksValue} numberOfLines={1}>
                {item.reviewRemarks}
              </Text>
            </View>
          )}

          {isTeamView && item.status === 'PENDING' && (
            <View style={styles.reviewActionsRow}>
              <TouchableOpacity
                style={[styles.reviewBtn, styles.rejectBtn]}
                onPress={() => {
                  setReviewRemarks('');
                  setReviewTarget({ leave: item, decision: 'REJECTED' });
                }}
              >
                <Text style={styles.rejectBtnText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.reviewBtn, styles.approveBtn]}
                onPress={() => {
                  setReviewRemarks('');
                  setReviewTarget({ leave: item, decision: 'APPROVED' });
                }}
              >
                <Text style={styles.approveBtnText}>Approve</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderHolidayCard = (h: HolidayItem, isNext: boolean, isPast: boolean) => {
    const dt = new Date(h.date);
    const monthShort = dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
    const dayNum = String(dt.getUTCDate()).padStart(2, '0');
    const weekday = dt.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
    const daysAway = getDaysUntil(h.date);

    return (
      <View key={h.id} style={[styles.holidayCard, isPast && styles.holidayCardPast]}>
        <View style={[styles.holidayDateBox, isNext && styles.holidayDateBoxNext]}>
          <Text style={[styles.holidayMonth, isNext && styles.holidayTextWhite]}>{monthShort}</Text>
          <Text style={[styles.holidayDay, isNext && styles.holidayTextWhite]}>{dayNum}</Text>
        </View>
        <View style={styles.holidayInfo}>
          <View style={styles.holidayTitleRow}>
            <Text style={styles.holidayName} numberOfLines={1}>
              {h.name}
            </Text>
            {isNext && (
              <View style={styles.nextBadge}>
                <Text style={styles.nextBadgeText}>
                  {daysAway === 0 ? 'Today' : daysAway === 1 ? 'Tomorrow' : `In ${daysAway}d`}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.holidayWeekday}>{weekday}</Text>
          {!!h.description && (
            <Text style={styles.holidayDesc} numberOfLines={2}>
              {h.description}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.contentContainer,
          {
            paddingTop: Math.max(insets.top, 12) + 8,
            paddingBottom: Math.max(insets.bottom, 16) + 24,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[ACCENT_BLUE]}
            tintColor={ACCENT_BLUE}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.screenTitle}>Leaves</Text>
            <Text style={styles.screenSubtitle}>{currentYear} Leave & Holiday Tracker</Text>
          </View>
          <TouchableOpacity style={styles.applyHeaderBtn} onPress={openApplyModal} activeOpacity={0.85}>
            <PlusIcon color="#FFFFFF" />
            <Text style={styles.applyHeaderBtnText}>Apply Leave</Text>
          </TouchableOpacity>
        </View>

        {/* Balance Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroBlobLarge} />
          <View style={styles.heroBlobSmall} />

          <View style={styles.heroTopRow}>
            <View>
              <Text style={styles.heroEyebrow}>PAID LEAVE BALANCE</Text>
              <View style={styles.heroNumberRow}>
                <Text style={styles.heroBigNum}>{balance ? balance.remainingPaid : '—'}</Text>
                <Text style={styles.heroUnit}>
                  / {balance ? balance.annualPaidQuota : '—'} days left
                </Text>
              </View>
            </View>
            <View style={styles.heroPercentPill}>
              <Text style={styles.heroPercentText}>{quotaPct}% left</Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${quotaPct}%` }]} />
          </View>

          <View style={styles.heroStatsRow}>
            <View style={styles.heroStatBox}>
              <Text style={styles.heroStatVal}>{balance ? balance.usedPaid : 0}</Text>
              <Text style={styles.heroStatLabel}>Used Paid</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatBox}>
              <Text style={styles.heroStatVal}>{myCounts.PENDING}</Text>
              <Text style={styles.heroStatLabel}>Pending</Text>
            </View>
            <View style={styles.heroStatDivider} />
            <View style={styles.heroStatBox}>
              <Text style={styles.heroStatVal}>{upcomingHolidays.length}</Text>
              <Text style={styles.heroStatLabel}>Holidays Left</Text>
            </View>
          </View>
        </View>

        {/* Segmented Tabs */}
        <View style={styles.segmentWrap}>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'my' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('my')}
          >
            <Text style={[styles.segmentText, activeTab === 'my' && styles.segmentTextActive]}>
              My Leaves ({leaves.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'holidays' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('holidays')}
          >
            <Text style={[styles.segmentText, activeTab === 'holidays' && styles.segmentTextActive]}>
              Holidays ({holidays.length})
            </Text>
          </TouchableOpacity>
          {canReview && (
            <TouchableOpacity
              style={[styles.segmentBtn, activeTab === 'approvals' && styles.segmentBtnActive]}
              onPress={() => setActiveTab('approvals')}
            >
              <Text
                style={[styles.segmentText, activeTab === 'approvals' && styles.segmentTextActive]}
              >
                Approvals{teamPendingCount > 0 ? ` (${teamPendingCount})` : ''}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="small" color={ACCENT_BLUE} />
            <Text style={styles.loadingText}>Loading leave records...</Text>
          </View>
        ) : activeTab === 'my' ? (
          <>
            {/* Status Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as StatusFilter[]).map((status) => {
                const active = myStatusFilter === status;
                const count = status === 'ALL' ? leaves.length : myCounts[status];
                const label = status === 'ALL' ? 'All' : STATUS_META[status].label;
                return (
                  <TouchableOpacity
                    key={status}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setMyStatusFilter(status)}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                      {label} ({count})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {filteredMyLeaves.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No leave requests found</Text>
                <Text style={styles.emptySub}>
                  {myStatusFilter === 'ALL'
                    ? 'Tap "Apply Leave" above whenever you need time off.'
                    : `You have no ${STATUS_META[myStatusFilter].label.toLowerCase()} leave requests.`}
                </Text>
              </View>
            ) : (
              <View style={styles.listGap}>
                {filteredMyLeaves.map((item) => renderLeaveCard(item, false))}
              </View>
            )}
          </>
        ) : activeTab === 'holidays' ? (
          <>
            {holidays.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No holidays published</Text>
                <Text style={styles.emptySub}>
                  Company holidays for {currentYear} will appear here once configured.
                </Text>
              </View>
            ) : (
              <View style={styles.listGap}>
                {upcomingHolidays.length > 0 && (
                  <>
                    <Text style={styles.sectionLabel}>Upcoming Holidays</Text>
                    {upcomingHolidays.map((h, idx) => renderHolidayCard(h, idx === 0, false))}
                  </>
                )}
                {pastHolidays.length > 0 && (
                  <>
                    <Text style={[styles.sectionLabel, upcomingHolidays.length > 0 && { marginTop: 8 }]}>
                      Earlier This Year
                    </Text>
                    {pastHolidays.map((h) => renderHolidayCard(h, false, true))}
                  </>
                )}
              </View>
            )}
          </>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {(['PENDING', 'ALL', 'APPROVED', 'REJECTED'] as StatusFilter[]).map((status) => {
                const active = teamStatusFilter === status;
                const label = status === 'ALL' ? 'All' : STATUS_META[status].label;
                return (
                  <TouchableOpacity
                    key={status}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setTeamStatusFilter(status)}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {filteredTeamLeaves.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>No requests to show</Text>
                <Text style={styles.emptySub}>
                  {teamStatusFilter === 'PENDING'
                    ? 'All team leave requests have been reviewed.'
                    : 'No team leave requests match this filter.'}
                </Text>
              </View>
            ) : (
              <View style={styles.listGap}>
                {filteredTeamLeaves.map((item) => renderLeaveCard(item, true))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* Apply Leave Modal */}
      <Modal
        visible={applyModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => {
          if (calendarTarget !== null) setCalendarTarget(null);
          else setApplyModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.sheetCard, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Apply for Leave</Text>
              <TouchableOpacity
                onPress={() => setApplyModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.sheetClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Leave Type</Text>
              <View style={styles.typeGrid}>
                {LEAVE_TYPE_OPTIONS.map((opt) => {
                  const active = leaveType === opt.value;
                  return (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.typeCard, active && styles.typeCardActive]}
                      onPress={() => handleSelectLeaveType(opt.value)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.typeCardTitle, active && styles.typeCardTitleActive]}>
                        {opt.label}
                      </Text>
                      <Text style={[styles.typeCardHint, active && styles.typeCardHintActive]}>
                        {opt.hint}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.datePickersRow}>
                <View style={styles.datePickerCol}>
                  <Text style={styles.fieldLabel}>Start Date</Text>
                  <TouchableOpacity
                    style={styles.dateInputBtn}
                    onPress={() => setCalendarTarget('start')}
                  >
                    <CalendarMiniIcon color={ACCENT_BLUE} />
                    <Text style={styles.dateInputText}>
                      {startDate ? formatDisplayDate(startDate) : 'Select'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.datePickerCol}>
                  <Text style={styles.fieldLabel}>End Date</Text>
                  <TouchableOpacity
                    style={[styles.dateInputBtn, leaveType === 'HALF_DAY' && styles.dateInputDisabled]}
                    disabled={leaveType === 'HALF_DAY'}
                    onPress={() => setCalendarTarget('end')}
                  >
                    <CalendarMiniIcon color={leaveType === 'HALF_DAY' ? '#94A3B8' : ACCENT_BLUE} />
                    <Text
                      style={[
                        styles.dateInputText,
                        leaveType === 'HALF_DAY' && { color: '#94A3B8' },
                      ]}
                    >
                      {endDate ? formatDisplayDate(endDate) : 'Select'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.fieldLabel}>Total Days</Text>
              <View style={styles.daysRow}>
                <TextInput
                  style={styles.daysInput}
                  keyboardType="decimal-pad"
                  value={totalDays}
                  onChangeText={setTotalDays}
                  placeholder="1"
                  editable={leaveType !== 'HALF_DAY'}
                />
                <Text style={styles.daysHelper}>
                  {leaveType === 'HALF_DAY'
                    ? 'Fixed at 0.5 day for Half Day leave'
                    : 'Auto-calculated from dates (editable for non-working days)'}
                </Text>
              </View>

              {exceedsPaidQuota && (
                <View style={styles.warningBanner}>
                  <Text style={styles.warningBannerText}>
                    Requested {parsedDays}d exceeds your remaining paid balance ({balance?.remainingPaid}d).
                  </Text>
                </View>
              )}

              <View style={styles.switchCard}>
                <View style={styles.switchTextWrap}>
                  <Text style={styles.switchTitle}>Sick Leave</Text>
                  <Text style={styles.switchSub}>
                    Medical certificate required for {medCertMinDays}+ days
                  </Text>
                </View>
                <Switch
                  value={isSickLeave}
                  onValueChange={setIsSickLeave}
                  trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                  thumbColor={isSickLeave ? BRAND_BLUE : '#F8FAFC'}
                />
              </View>

              {showsMedCertNotice && (
                <View style={styles.warningBanner}>
                  <Text style={styles.warningBannerText}>
                    Note: Policy requires a medical certificate for sick leave of {medCertMinDays} or more days.
                  </Text>
                </View>
              )}

              <View style={styles.switchCard}>
                <View style={styles.switchTextWrap}>
                  <Text style={styles.switchTitle}>Emergency Leave</Text>
                  <Text style={styles.switchSub}>Flag request as urgent for manager review</Text>
                </View>
                <Switch
                  value={isEmergency}
                  onValueChange={setIsEmergency}
                  trackColor={{ false: '#CBD5E1', true: '#FCA5A5' }}
                  thumbColor={isEmergency ? '#DC2626' : '#F8FAFC'}
                />
              </View>

              <Text style={styles.fieldLabel}>Reason</Text>
              <TextInput
                style={styles.reasonInput}
                placeholder="Briefly describe the reason for your leave..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                value={reason}
                onChangeText={setReason}
              />

              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
                onPress={submitLeave}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>Submit Leave Request</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>

          {calendarTarget !== null && (
            <TouchableOpacity
              style={styles.inlineCalendarOverlay}
              activeOpacity={1}
              onPress={() => setCalendarTarget(null)}
            >
              <CalendarPickerCard
                visible={calendarTarget !== null}
                selectedDate={calendarTarget === 'start' ? startDate : endDate}
                minimumDate={calendarTarget === 'end' && startDate ? startDate : undefined}
                title={calendarTarget === 'start' ? 'Select Start Date' : 'Select End Date'}
                onSelect={handleDatePicked}
                onClose={() => setCalendarTarget(null)}
              />
            </TouchableOpacity>
          )}
        </KeyboardAvoidingView>
      </Modal>

      {/* Leave Detail Modal */}
      <Modal
        visible={selectedLeave !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setSelectedLeave(null)}
      >
        <TouchableOpacity
          style={styles.centerBackdrop}
          activeOpacity={1}
          onPress={() => setSelectedLeave(null)}
        >
          <TouchableOpacity style={styles.detailCard} activeOpacity={1} onPress={() => {}}>
            {selectedLeave && (
              <>
                <View style={styles.detailHeader}>
                  <View>
                    <Text style={styles.detailType}>
                      {TYPE_LABELS[selectedLeave.leaveType] || selectedLeave.leaveType}
                    </Text>
                    <Text style={styles.detailDates}>
                      {formatDateRange(selectedLeave.startDate, selectedLeave.endDate)} •{' '}
                      {selectedLeave.totalDays} {selectedLeave.totalDays === 1 ? 'day' : 'days'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: STATUS_META[selectedLeave.status].bg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        { color: STATUS_META[selectedLeave.status].text },
                      ]}
                    >
                      {STATUS_META[selectedLeave.status].label}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Reason</Text>
                  <Text style={styles.detailValue}>{selectedLeave.reason || '—'}</Text>
                </View>

                {(selectedLeave.isSickLeave ||
                  selectedLeave.isEmergency ||
                  selectedLeave.isSandwichFlagged) && (
                  <View style={styles.detailFlagsRow}>
                    {selectedLeave.isSickLeave && (
                      <View style={[styles.flagPill, { backgroundColor: '#EFF6FF' }]}>
                        <Text style={[styles.flagPillText, { color: '#1D4ED8' }]}>Sick Leave</Text>
                      </View>
                    )}
                    {selectedLeave.isEmergency && (
                      <View style={[styles.flagPill, { backgroundColor: '#FFF1F2' }]}>
                        <Text style={[styles.flagPillText, { color: '#BE123C' }]}>Emergency</Text>
                      </View>
                    )}
                    {selectedLeave.isSandwichFlagged && (
                      <View style={[styles.flagPill, { backgroundColor: '#FEF3C7' }]}>
                        <Text style={[styles.flagPillText, { color: '#B45309' }]}>
                          Sandwich Rule Flagged
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {!!selectedLeave.reviewRemarks && (
                  <View style={styles.detailRemarksBox}>
                    <Text style={styles.detailLabel}>Reviewer Remarks</Text>
                    <Text style={styles.detailValue}>{selectedLeave.reviewRemarks}</Text>
                  </View>
                )}

                <Text style={styles.detailTimestamp}>
                  Applied on {formatDisplayDate(selectedLeave.createdAt)}
                  {selectedLeave.reviewedAt
                    ? ` • Reviewed ${formatDisplayDate(selectedLeave.reviewedAt)}`
                    : ''}
                </Text>

                <TouchableOpacity
                  style={styles.detailCloseBtn}
                  onPress={() => setSelectedLeave(null)}
                >
                  <Text style={styles.detailCloseBtnText}>Close</Text>
                </TouchableOpacity>
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Manager Review Modal */}
      <Modal
        visible={reviewTarget !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setReviewTarget(null)}
      >
        <KeyboardAvoidingView
          style={styles.centerBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.detailCard}>
            {reviewTarget && (
              <>
                <Text style={styles.sheetTitle}>
                  {reviewTarget.decision === 'APPROVED' ? 'Approve Leave' : 'Reject Leave'}
                </Text>
                <Text style={styles.reviewSub}>
                  {reviewTarget.leave.employee?.fullName} •{' '}
                  {formatDateRange(reviewTarget.leave.startDate, reviewTarget.leave.endDate)} (
                  {reviewTarget.leave.totalDays}d)
                </Text>

                <Text style={styles.fieldLabel}>Remarks (Optional)</Text>
                <TextInput
                  style={styles.reasonInput}
                  placeholder="Add a note for the employee..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  value={reviewRemarks}
                  onChangeText={setReviewRemarks}
                />

                <View style={styles.reviewModalBtns}>
                  <TouchableOpacity
                    style={[styles.reviewBtn, styles.cancelModalBtn]}
                    onPress={() => setReviewTarget(null)}
                    disabled={reviewSubmitting}
                  >
                    <Text style={styles.cancelModalBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.reviewBtn,
                      reviewTarget.decision === 'APPROVED' ? styles.approveBtn : styles.rejectSolidBtn,
                    ]}
                    onPress={submitReview}
                    disabled={reviewSubmitting}
                  >
                    {reviewSubmitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.approveBtnText}>
                        Confirm {reviewTarget.decision === 'APPROVED' ? 'Approval' : 'Rejection'}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const iconStyles = StyleSheet.create({
  calBox: { width: 15, height: 15, justifyContent: 'flex-end', alignItems: 'center' },
  calPin: { position: 'absolute', top: 0, width: 2, height: 4, borderRadius: 1 },
  calBody: { width: 13, height: 12, borderWidth: 1.5, borderRadius: 2.5, overflow: 'hidden' },
  calHeader: { height: 4, borderBottomWidth: 1.2 },
  plusWrap: { width: 13, height: 13, alignItems: 'center', justifyContent: 'center' },
  plusH: { position: 'absolute', width: 11, height: 2, borderRadius: 1 },
  plusV: { position: 'absolute', width: 2, height: 11, borderRadius: 1 },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F1F5F9' },
  container: { flex: 1 },
  contentContainer: { paddingHorizontal: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  screenTitle: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  screenSubtitle: { fontSize: 12, color: '#64748B', marginTop: 2, fontWeight: '500' },
  applyHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: BRAND_BLUE,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  applyHeaderBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  heroCard: {
    backgroundColor: BRAND_BLUE,
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  heroBlobLarge: {
    position: 'absolute',
    right: -24,
    top: -28,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroBlobSmall: {
    position: 'absolute',
    right: 60,
    bottom: -36,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  heroEyebrow: {
    color: '#BFDBFE',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  heroNumberRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 },
  heroBigNum: { color: '#FFFFFF', fontSize: 32, fontWeight: '800' },
  heroUnit: { color: '#DBEAFE', fontSize: 14, fontWeight: '600' },
  heroPercentPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroPercentText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
    marginTop: 14,
    marginBottom: 14,
  },
  progressFill: { height: '100%', borderRadius: 999, backgroundColor: '#FFFFFF' },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 10,
  },
  heroStatBox: { flex: 1, alignItems: 'center' },
  heroStatVal: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  heroStatLabel: { color: '#DBEAFE', fontSize: 11, marginTop: 2, fontWeight: '500' },
  heroStatDivider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.2)' },

  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentBtnActive: { backgroundColor: '#FFFFFF' },
  segmentText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  segmentTextActive: { color: '#0F172A', fontWeight: '700' },

  filterRow: { gap: 8, paddingBottom: 12 },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: { backgroundColor: BRAND_BLUE, borderColor: BRAND_BLUE },
  filterChipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  filterChipTextActive: { color: '#FFFFFF' },

  listGap: { gap: 10 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: '#475569', marginBottom: 2 },

  leaveCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  cardAccentBar: { width: 5 },
  cardBody: { flex: 1, padding: 14 },
  empHeaderRow: { marginBottom: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  empName: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  empMeta: { fontSize: 11, color: '#64748B', marginTop: 2 },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  badgesWrap: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  typePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typePillText: { fontSize: 11, fontWeight: '700', color: '#0F172A' },
  flagPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  flagPillText: { fontSize: 11, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  dateText: { fontSize: 13, fontWeight: '600', color: '#334155', flex: 1 },
  daysBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  daysBadgeText: { fontSize: 11, fontWeight: '700', color: ACCENT_BLUE },
  reasonText: { fontSize: 13, color: '#64748B', lineHeight: 18 },
  remarksStrip: {
    flexDirection: 'row',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  remarksLabel: { fontSize: 12, fontWeight: '600', color: '#475569' },
  remarksValue: { fontSize: 12, color: '#64748B', flex: 1 },

  reviewActionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  reviewBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  approveBtn: { backgroundColor: '#16A34A' },
  approveBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  rejectBtn: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  rejectBtnText: { color: '#DC2626', fontSize: 13, fontWeight: '700' },
  rejectSolidBtn: { backgroundColor: '#DC2626' },

  holidayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  holidayCardPast: { opacity: 0.65 },
  holidayDateBox: {
    width: 52,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  holidayDateBoxNext: { backgroundColor: BRAND_BLUE },
  holidayMonth: { fontSize: 10, fontWeight: '700', color: ACCENT_BLUE },
  holidayDay: { fontSize: 19, fontWeight: '800', color: BRAND_BLUE },
  holidayTextWhite: { color: '#FFFFFF' },
  holidayInfo: { flex: 1 },
  holidayTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  holidayName: { fontSize: 15, fontWeight: '700', color: '#0F172A', flex: 1 },
  nextBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  nextBadgeText: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  holidayWeekday: { fontSize: 12, color: '#64748B', marginTop: 2 },
  holidayDesc: { fontSize: 12, color: '#475569', marginTop: 4 },

  loadingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  loadingText: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  emptySub: { fontSize: 13, color: '#64748B', marginTop: 4, textAlign: 'center' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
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
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '90%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  sheetClose: { fontSize: 18, color: '#64748B', fontWeight: '700' },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6 },
  typeGrid: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  typeCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  typeCardActive: { backgroundColor: BRAND_BLUE, borderColor: BRAND_BLUE },
  typeCardTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  typeCardTitleActive: { color: '#FFFFFF' },
  typeCardHint: { fontSize: 10, color: '#64748B', marginTop: 2, textAlign: 'center' },
  typeCardHintActive: { color: '#DBEAFE' },

  datePickersRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  datePickerCol: { flex: 1 },
  dateInputBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#FFFFFF',
  },
  dateInputDisabled: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  dateInputText: { fontSize: 13, fontWeight: '600', color: '#0F172A' },

  daysRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  daysInput: {
    width: 76,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  daysHelper: { flex: 1, fontSize: 12, color: '#64748B', lineHeight: 16 },

  warningBanner: {
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  warningBannerText: { fontSize: 12, color: '#92400E', fontWeight: '600' },

  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  switchTextWrap: { flex: 1, paddingRight: 10 },
  switchTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  switchSub: { fontSize: 11, color: '#64748B', marginTop: 2 },

  reasonInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    minHeight: 84,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
  },
  submitBtn: {
    backgroundColor: BRAND_BLUE,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },

  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 14,
  },
  detailType: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  detailDates: { fontSize: 13, color: '#475569', marginTop: 3, fontWeight: '600' },
  detailSection: { marginBottom: 12 },
  detailLabel: { fontSize: 11, fontWeight: '700', color: '#64748B', marginBottom: 4 },
  detailValue: { fontSize: 14, color: '#0F172A', lineHeight: 20 },
  detailFlagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  detailRemarksBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailTimestamp: { fontSize: 11, color: '#94A3B8', marginBottom: 14 },
  detailCloseBtn: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  detailCloseBtnText: { fontSize: 14, fontWeight: '700', color: '#334155' },

  reviewSub: { fontSize: 13, color: '#475569', marginTop: 4, marginBottom: 14 },
  reviewModalBtns: { flexDirection: 'row', gap: 10 },
  cancelModalBtn: { backgroundColor: '#F1F5F9' },
  cancelModalBtnText: { color: '#334155', fontSize: 13, fontWeight: '700' },
});
