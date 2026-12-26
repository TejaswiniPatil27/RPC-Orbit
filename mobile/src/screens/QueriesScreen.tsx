import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import {
  fetchQueries,
  QueryItem,
  QueryStatus,
  resolveQuery,
} from '../api/queries';

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN_HR', 'MANAGEMENT'];

const STATUS_META: Record<
  QueryStatus,
  { label: string; bg: string; text: string }
> = {
  OPEN: { label: 'Open', bg: '#FEF3C7', text: '#B45309' },
  IN_PROGRESS: { label: 'In Progress', bg: '#DBEAFE', text: '#1D4ED8' },
  RESOLVED: { label: 'Resolved', bg: '#DCFCE7', text: '#15803D' },
};

const FILTER_OPTIONS: { key: 'ALL' | QueryStatus; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'OPEN', label: 'Open' },
  { key: 'IN_PROGRESS', label: 'In Progress' },
  { key: 'RESOLVED', label: 'Resolved' },
];

export const QueriesScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [queries, setQueries] = useState<QueryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | QueryStatus>('ALL');

  const [selectedQuery, setSelectedQuery] = useState<QueryItem | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolving, setResolving] = useState(false);

  const loadQueries = useCallback(async () => {
    try {
      const data = await fetchQueries(
        statusFilter === 'ALL' ? undefined : { status: statusFilter },
      );
      setQueries(data);
    } catch (err: any) {
      Alert.alert(
        'Error',
        err?.response?.data?.message || 'Failed to load queries',
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useFocusEffect(
    useCallback(() => {
      loadQueries();
    }, [loadQueries]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadQueries();
    } finally {
      setRefreshing(false);
    }
  }, [loadQueries]);

  const canResolveSelected = (item: QueryItem | null): boolean => {
    if (!item || !user) return false;
    if (ADMIN_ROLES.includes(user.role)) return true;
    return Boolean(user.department && user.department === item.department.name);
  };

  const handleResolve = async () => {
    if (!selectedQuery) return;
    setResolving(true);
    try {
      await resolveQuery(selectedQuery.id, {
        status: 'RESOLVED',
        resolutionNote: resolutionNote.trim() || undefined,
      });
      setSelectedQuery(null);
      setResolutionNote('');
      await loadQueries();
    } catch (err: any) {
      Alert.alert(
        'Error',
        err?.response?.data?.message || 'Failed to resolve query',
      );
    } finally {
      setResolving(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Queries</Text>
        <TouchableOpacity
          style={styles.addHeaderBtn}
          onPress={() => navigation.navigate('RaiseQuery')}
        >
          <Text style={styles.addHeaderBtnText}>+ Raise</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setStatusFilter(opt.key)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    active && styles.filterPillTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0B3B75" />
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#0B3B75']}
            />
          }
        >
          {queries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No queries found</Text>
              <Text style={styles.emptySub}>
                Tap &ldquo;+ Raise&rdquo; to submit a query to a department.
              </Text>
            </View>
          ) : (
            queries.map((item) => {
              const st = STATUS_META[item.status] || STATUS_META.OPEN;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.card}
                  activeOpacity={0.8}
                  onPress={() => {
                    setSelectedQuery(item);
                    setResolutionNote(item.resolutionNote || '');
                  }}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.deptBadge}>
                      <Text style={styles.deptBadgeText}>
                        {item.department.name}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                      <Text style={[styles.statusText, { color: st.text }]}>
                        {st.label}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.description} numberOfLines={3}>
                    {item.description}
                  </Text>

                  <View style={styles.cardFooter}>
                    <Text style={styles.metaText}>
                      By {item.raisedBy.fullName} ({item.raisedBy.employeeCode})
                    </Text>
                    <Text style={styles.metaText}>
                      {new Date(item.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </Text>
                  </View>

                  {item.resolutionNote ? (
                    <View style={styles.notePreview}>
                      <Text style={styles.notePreviewLabel}>Resolution:</Text>
                      <Text style={styles.notePreviewText} numberOfLines={2}>
                        {item.resolutionNote}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Detail / Resolve Modal */}
      <Modal
        visible={Boolean(selectedQuery)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedQuery(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            {selectedQuery && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Query Details</Text>
                  <TouchableOpacity onPress={() => setSelectedQuery(null)}>
                    <Text style={styles.modalClose}>Close</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ maxHeight: 420 }}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Department</Text>
                    <Text style={styles.detailValue}>
                      {selectedQuery.department.name}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Raised By</Text>
                    <Text style={styles.detailValue}>
                      {selectedQuery.raisedBy.fullName} (
                      {selectedQuery.raisedBy.employeeCode})
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Status</Text>
                    <Text style={styles.detailValue}>
                      {STATUS_META[selectedQuery.status]?.label || selectedQuery.status}
                    </Text>
                  </View>

                  <Text style={[styles.detailLabel, { marginTop: 12 }]}>
                    Query
                  </Text>
                  <Text style={styles.detailBody}>
                    {selectedQuery.description}
                  </Text>

                  {selectedQuery.resolvedBy ? (
                    <View style={styles.resolvedInfo}>
                      <Text style={styles.detailLabel}>
                        Resolved By: {selectedQuery.resolvedBy.fullName} (
                        {selectedQuery.resolvedBy.employeeCode})
                      </Text>
                      {selectedQuery.resolutionNote ? (
                        <Text style={styles.detailBody}>
                          {selectedQuery.resolutionNote}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}

                  {selectedQuery.status !== 'RESOLVED' &&
                    canResolveSelected(selectedQuery) && (
                      <View style={{ marginTop: 16 }}>
                        <Text style={styles.detailLabel}>
                          Resolution Note (Optional)
                        </Text>
                        <TextInput
                          style={styles.noteInput}
                          multiline
                          numberOfLines={3}
                          textAlignVertical="top"
                          placeholder="Add resolution remarks..."
                          placeholderTextColor="#94A3B8"
                          value={resolutionNote}
                          onChangeText={setResolutionNote}
                        />
                        <TouchableOpacity
                          style={[
                            styles.resolveBtn,
                            resolving && { opacity: 0.7 },
                          ]}
                          onPress={handleResolve}
                          disabled={resolving}
                        >
                          {resolving ? (
                            <ActivityIndicator color="#FFFFFF" />
                          ) : (
                            <Text style={styles.resolveBtnText}>
                              Mark as Resolved
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { width: 48, alignItems: 'flex-start' },
  backText: { color: '#FFFFFF', fontSize: 22, fontWeight: '600' },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  addHeaderBtn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addHeaderBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  filterBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    marginRight: 8,
  },
  filterPillActive: { backgroundColor: '#0B3B75' },
  filterPillText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  filterPillTextActive: { color: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 32 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  emptySub: { fontSize: 13, color: '#64748B', marginTop: 4, textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  deptBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  deptBadgeText: { fontSize: 12, fontWeight: '700', color: '#1D4ED8' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusText: { fontSize: 11, fontWeight: '700' },
  description: { fontSize: 14, color: '#1E293B', lineHeight: 20 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  metaText: { fontSize: 12, color: '#64748B' },
  notePreview: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
  },
  notePreviewLabel: { fontSize: 11, fontWeight: '700', color: '#15803D' },
  notePreviewText: { fontSize: 12, color: '#166534', marginTop: 2 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  modalClose: { fontSize: 14, fontWeight: '600', color: '#0B3B75' },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  detailLabel: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  detailValue: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  detailBody: {
    fontSize: 14,
    color: '#1E293B',
    lineHeight: 20,
    marginTop: 4,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 10,
  },
  resolvedInfo: {
    marginTop: 12,
    padding: 10,
    backgroundColor: '#F0FDF4',
    borderRadius: 10,
  },
  noteInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 10,
    marginTop: 6,
    minHeight: 80,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  resolveBtn: {
    marginTop: 12,
    backgroundColor: '#15803D',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  resolveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
