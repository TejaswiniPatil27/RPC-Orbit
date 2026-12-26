import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AnnouncementPriority,
  EmployeeAnnouncement,
  fetchAnnouncements,
  markAllAnnouncementsRead,
  markAnnouncementRead,
} from '../api/announcements';

const PRIORITY_STYLE: Record<AnnouncementPriority, { label: string; bg: string; text: string }> = {
  NORMAL: { label: 'Notice', bg: '#F1F5F9', text: '#475569' },
  IMPORTANT: { label: 'Important', bg: '#FEF3C7', text: '#B45309' },
  URGENT: { label: 'Urgent', bg: '#FEE2E2', text: '#B91C1C' },
};

export const AnnouncementsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [items, setItems] = useState<EmployeeAnnouncement[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await fetchAnnouncements();
      setItems(res.items);
      setUnreadCount(res.unreadCount);
    } catch (e) {
      console.error('Failed to load announcements', e);
    } finally {
      setLoading(false);
    }
  }, []);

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

  const handlePressItem = async (item: EmployeeAnnouncement) => {
    setExpandedId((prev) => (prev === item.id ? null : item.id));
    if (!item.isRead) {
      setItems((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, isRead: true } : a)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await markAnnouncementRead(item.id);
      } catch (e) {
        console.error('Failed to mark announcement read', e);
      }
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((a) => ({ ...a, isRead: true })));
    setUnreadCount(0);
    try {
      await markAllAnnouncementsRead();
    } catch (e) {
      console.error('Failed to mark all read', e);
    }
  };

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Announcements</Text>
        {unreadCount > 0 ? (
          <TouchableOpacity onPress={handleMarkAllRead} style={styles.markAllBtn}>
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.headerRightPlaceholder} />
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0B3B75" />
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#0B3B75']} />
          }
        >
          {items.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No announcements yet</Text>
              <Text style={styles.emptySub}>
                Company-wide notices and updates from management will appear here.
              </Text>
            </View>
          ) : (
            items.map((item) => {
              const pStyle = PRIORITY_STYLE[item.priority] || PRIORITY_STYLE.NORMAL;
              const expanded = expandedId === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.card,
                    !item.isRead && styles.cardUnread,
                    item.isPinned && styles.cardPinned,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => handlePressItem(item)}
                >
                  <View style={styles.cardTopRow}>
                    <View style={styles.badgesRow}>
                      {!item.isRead && <View style={styles.unreadDot} />}
                      {item.isPinned && (
                        <View style={styles.pinBadge}>
                          <Text style={styles.pinBadgeText}>Pinned</Text>
                        </View>
                      )}
                      <View style={[styles.priorityBadge, { backgroundColor: pStyle.bg }]}>
                        <Text style={[styles.priorityText, { color: pStyle.text }]}>
                          {pStyle.label}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.dateText}>
                      {new Date(item.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </Text>
                  </View>

                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.body} numberOfLines={expanded ? undefined : 3}>
                    {item.content}
                  </Text>

                  <View style={styles.footerRow}>
                    <Text style={styles.metaText}>
                      By {item.createdBy?.fullName || 'Admin'}
                    </Text>
                    <Text style={styles.expandHint}>
                      {expanded ? 'Show less' : 'Tap to read'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 16,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { minWidth: 64 },
  backText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  headerTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  markAllBtn: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  markAllText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  headerRightPlaceholder: { minWidth: 64 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { flex: 1 },
  listContent: { padding: 16, gap: 12, paddingBottom: 32 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  emptySub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 6 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardUnread: {
    borderColor: '#93C5FD',
    backgroundColor: '#F8FBFF',
  },
  cardPinned: {
    borderLeftWidth: 4,
    borderLeftColor: '#0B3B75',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  pinBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pinBadgeText: { fontSize: 11, fontWeight: '700', color: '#1D4ED8' },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityText: { fontSize: 11, fontWeight: '700' },
  dateText: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  title: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  body: { fontSize: 13, color: '#334155', lineHeight: 19 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  metaText: { fontSize: 11, color: '#64748B' },
  expandHint: { fontSize: 11, color: '#1D4ED8', fontWeight: '600' },
});
