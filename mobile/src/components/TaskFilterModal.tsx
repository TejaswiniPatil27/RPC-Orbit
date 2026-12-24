import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { CalendarModal } from './CalendarModal';

export type FilterPriority = 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type FilterStatus = 'ALL' | 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type FilterDueDatePreset = 'ALL' | 'TODAY' | 'OVERDUE' | 'UPCOMING' | 'NO_DUE_DATE' | 'CUSTOM';

export interface TaskFilters {
  priority: FilterPriority;
  status: FilterStatus;
  dueDatePreset: FilterDueDatePreset;
  dueDateFrom: string;
  dueDateTo: string;
  createdById: string;
  assigneeId: string;
}

export const DEFAULT_TASK_FILTERS: TaskFilters = {
  priority: 'ALL',
  status: 'ALL',
  dueDatePreset: 'ALL',
  dueDateFrom: '',
  dueDateTo: '',
  createdById: '',
  assigneeId: '',
};

export interface EmployeeOption {
  id: string;
  employeeCode: string;
  fullName: string;
}

interface TaskFilterModalProps {
  visible: boolean;
  activeTab: 'my' | 'all';
  filters: TaskFilters;
  employees: EmployeeOption[];
  onApply: (filters: TaskFilters) => void;
  onClose: () => void;
}

const PRIORITY_OPTIONS: { value: FilterPriority; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

const STATUS_OPTIONS: { value: FilterStatus; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'NOT_STARTED', label: 'Not Started' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const DUE_DATE_OPTIONS: { value: FilterDueDatePreset; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'TODAY', label: 'Today' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'UPCOMING', label: 'Upcoming (7d)' },
  { value: 'NO_DUE_DATE', label: 'No Due Date' },
  { value: 'CUSTOM', label: 'Custom Range' },
];

const toLocalYmd = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseYmd = (ymd: string): Date | null => {
  if (!ymd) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};

export const TaskFilterModal: React.FC<TaskFilterModalProps> = ({
  visible,
  activeTab,
  filters,
  employees,
  onApply,
  onClose,
}) => {
  const [draft, setDraft] = useState<TaskFilters>(filters);
  const [pickerTarget, setPickerTarget] = useState<'createdBy' | 'assignee' | null>(null);
  const [empSearch, setEmpSearch] = useState('');
  const [dateTarget, setDateTarget] = useState<'from' | 'to' | null>(null);

  useEffect(() => {
    if (visible) {
      setDraft(filters);
    }
  }, [visible, filters]);

  const filteredEmployees = employees.filter((e) => {
    const q = empSearch.trim().toLowerCase();
    if (!q) return true;
    return e.fullName.toLowerCase().includes(q) || e.employeeCode.toLowerCase().includes(q);
  });

  const getEmployeeLabel = (id: string, fallback: string) => {
    if (!id) return fallback;
    if (id === 'UNASSIGNED') return 'Unassigned';
    const found = employees.find((e) => e.id === id);
    return found ? `${found.fullName} (${found.employeeCode})` : fallback;
  };

  const handleReset = () => {
    setDraft(DEFAULT_TASK_FILTERS);
  };

  const handleApply = () => {
    onApply(
      activeTab === 'my'
        ? { ...draft, assigneeId: '' }
        : draft,
    );
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Filter Tasks</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.sheetBody} contentContainerStyle={styles.sheetBodyContent}>
            {/* Priority */}
            <Text style={styles.sectionLabel}>Priority</Text>
            <View style={styles.chipWrap}>
              {PRIORITY_OPTIONS.map((opt) => {
                const active = draft.priority === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDraft((prev) => ({ ...prev, priority: opt.value }))}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Task Status */}
            <Text style={styles.sectionLabel}>Task Status</Text>
            <View style={styles.chipWrap}>
              {STATUS_OPTIONS.map((opt) => {
                const active = draft.status === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setDraft((prev) => ({ ...prev, status: opt.value }))}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Due Date */}
            <Text style={styles.sectionLabel}>Due Date</Text>
            <View style={styles.chipWrap}>
              {DUE_DATE_OPTIONS.map((opt) => {
                const active = draft.dueDatePreset === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() =>
                      setDraft((prev) => ({
                        ...prev,
                        dueDatePreset: opt.value,
                        ...(opt.value !== 'CUSTOM' ? { dueDateFrom: '', dueDateTo: '' } : {}),
                      }))
                    }
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {draft.dueDatePreset === 'CUSTOM' && (
              <View style={styles.dateRow}>
                <TouchableOpacity style={styles.dateBtn} onPress={() => setDateTarget('from')}>
                  <Text style={styles.dateBtnLabel}>From</Text>
                  <Text style={styles.dateBtnValue}>{draft.dueDateFrom || 'Select date'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.dateBtn} onPress={() => setDateTarget('to')}>
                  <Text style={styles.dateBtnLabel}>To</Text>
                  <Text style={styles.dateBtnValue}>{draft.dueDateTo || 'Select date'}</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Assigned By */}
            <Text style={styles.sectionLabel}>Assigned By</Text>
            <TouchableOpacity
              style={styles.selectorBtn}
              onPress={() => {
                setEmpSearch('');
                setPickerTarget('createdBy');
              }}
            >
              <Text style={styles.selectorText} numberOfLines={1}>
                {getEmployeeLabel(draft.createdById, 'All Creators')}
              </Text>
              <Text style={styles.selectorAction}>Change</Text>
            </TouchableOpacity>

            {/* Assigned To */}
            <Text style={styles.sectionLabel}>Assigned To</Text>
            {activeTab === 'my' ? (
              <View style={[styles.selectorBtn, styles.selectorDisabled]}>
                <Text style={styles.selectorDisabledText}>Assigned to you (My Task)</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.selectorBtn}
                onPress={() => {
                  setEmpSearch('');
                  setPickerTarget('assignee');
                }}
              >
                <Text style={styles.selectorText} numberOfLines={1}>
                  {getEmployeeLabel(draft.assigneeId, 'All Assignees')}
                </Text>
                <Text style={styles.selectorAction}>Change</Text>
              </TouchableOpacity>
            )}
          </ScrollView>

          <View style={styles.sheetFooter}>
            <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
              <Text style={styles.resetBtnText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyBtn} onPress={handleApply}>
              <Text style={styles.applyBtnText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Employee Picker Modal */}
      <Modal
        visible={pickerTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerTarget(null)}
      >
        <View style={styles.pickerBackdrop}>
          <View style={styles.pickerCard}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>
                {pickerTarget === 'createdBy' ? 'Select Assigned By' : 'Select Assigned To'}
              </Text>
              <TouchableOpacity onPress={() => setPickerTarget(null)}>
                <Text style={styles.closeText}>Done</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Search name or code..."
              placeholderTextColor="#94A3B8"
              value={empSearch}
              onChangeText={setEmpSearch}
            />
            <FlatList
              data={filteredEmployees}
              keyExtractor={(item) => item.id}
              ListHeaderComponent={
                <View>
                  <TouchableOpacity
                    style={styles.empRow}
                    onPress={() => {
                      if (pickerTarget === 'createdBy') {
                        setDraft((prev) => ({ ...prev, createdById: '' }));
                      } else {
                        setDraft((prev) => ({ ...prev, assigneeId: '' }));
                      }
                      setPickerTarget(null);
                    }}
                  >
                    <Text style={styles.empRowName}>
                      {pickerTarget === 'createdBy' ? 'All Creators' : 'All Assignees'}
                    </Text>
                  </TouchableOpacity>
                  {pickerTarget === 'assignee' && (
                    <TouchableOpacity
                      style={styles.empRow}
                      onPress={() => {
                        setDraft((prev) => ({ ...prev, assigneeId: 'UNASSIGNED' }));
                        setPickerTarget(null);
                      }}
                    >
                      <Text style={styles.empRowName}>Unassigned</Text>
                    </TouchableOpacity>
                  )}
                </View>
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.empRow}
                  onPress={() => {
                    if (pickerTarget === 'createdBy') {
                      setDraft((prev) => ({ ...prev, createdById: item.id }));
                    } else {
                      setDraft((prev) => ({ ...prev, assigneeId: item.id }));
                    }
                    setPickerTarget(null);
                  }}
                >
                  <Text style={styles.empRowName}>{item.fullName}</Text>
                  <Text style={styles.empRowCode}>{item.employeeCode}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Date Picker Modal */}
      <CalendarModal
        visible={dateTarget !== null}
        title={dateTarget === 'from' ? 'Due Date From' : 'Due Date To'}
        selectedDate={
          dateTarget === 'from'
            ? parseYmd(draft.dueDateFrom)
            : dateTarget === 'to'
            ? parseYmd(draft.dueDateTo)
            : null
        }
        onSelect={(date) => {
          const ymd = toLocalYmd(date);
          if (dateTarget === 'from') {
            setDraft((prev) => ({ ...prev, dueDateFrom: ymd }));
          } else if (dateTarget === 'to') {
            setDraft((prev) => ({ ...prev, dueDateTo: ymd }));
          }
          setDateTarget(null);
        }}
        onClear={() => {
          if (dateTarget === 'from') {
            setDraft((prev) => ({ ...prev, dueDateFrom: '' }));
          } else if (dateTarget === 'to') {
            setDraft((prev) => ({ ...prev, dueDateTo: '' }));
          }
          setDateTarget(null);
        }}
        onClose={() => setDateTarget(null)}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  closeText: { fontSize: 14, fontWeight: '600', color: '#0B3B75' },
  sheetBody: { maxHeight: 480 },
  sheetBodyContent: { padding: 18, paddingBottom: 24 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 14,
    marginBottom: 8,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  chipActive: {
    backgroundColor: '#0B3B75',
    borderColor: '#0B3B75',
  },
  chipText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#FFFFFF' },
  dateRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  dateBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
  },
  dateBtnLabel: { fontSize: 11, fontWeight: '600', color: '#64748B' },
  dateBtnValue: { fontSize: 13, fontWeight: '600', color: '#0F172A', marginTop: 2 },
  selectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#FFFFFF',
  },
  selectorDisabled: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  selectorDisabledText: { fontSize: 13, color: '#64748B' },
  selectorText: { flex: 1, fontSize: 14, color: '#0F172A', fontWeight: '500', marginRight: 8 },
  selectorAction: { fontSize: 13, fontWeight: '600', color: '#0B3B75' },
  sheetFooter: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  resetBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  resetBtnText: { fontSize: 14, fontWeight: '600', color: '#334155' },
  applyBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#0B3B75',
    alignItems: 'center',
  },
  applyBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  pickerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    maxHeight: '75%',
    padding: 16,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pickerTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  searchInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 10,
  },
  empRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  empRowName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  empRowCode: { fontSize: 12, color: '#64748B' },
});
