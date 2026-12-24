import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../api/client';
import { CalendarModal } from '../components/CalendarModal';
import { TaskItem, TaskPriority } from './TasksScreen';

interface EmployeeOption {
  id: string;
  employeeCode: string;
  fullName: string;
  department?: { id: string; name: string } | null;
}

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

export const CreateEditTaskScreen: React.FC<{ route: any; navigation: any }> = ({
  route,
  navigation,
}) => {
  const editingTask: TaskItem | undefined = route.params?.task;
  const insets = useSafeAreaInsets();

  const [title, setTitle] = useState(editingTask?.title || '');
  const [description, setDescription] = useState(editingTask?.description || '');
  const [priority, setPriority] = useState<TaskPriority>(editingTask?.priority || 'MEDIUM');
  const [assigneeId, setAssigneeId] = useState<string>(editingTask?.assigneeId || '');
  const [dueDate, setDueDate] = useState<Date | null>(
    editingTask?.dueDate ? new Date(editingTask.dueDate) : null,
  );
  const [instructions, setInstructions] = useState(editingTask?.instructions || '');

  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [showAssigneeModal, setShowAssigneeModal] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: editingTask ? `Edit ${editingTask.taskNumber}` : 'Create Task',
    });
  }, [editingTask, navigation]);

  useEffect(() => {
    api
      .get<EmployeeOption[]>('/tasks/assignees')
      .then((res) => setEmployees(res.data))
      .catch(console.error);
  }, []);

  const selectedEmployee = employees.find((e) => e.id === assigneeId);

  const filteredEmployees = employees.filter((e) => {
    const q = employeeSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      e.fullName.toLowerCase().includes(q) ||
      e.employeeCode.toLowerCase().includes(q)
    );
  });

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Please enter a Task Title.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        assigneeId: assigneeId || undefined,
        dueDate: dueDate ? dueDate.toISOString() : undefined,
        instructions: instructions.trim() || undefined,
      };

      if (editingTask) {
        await api.patch(`/tasks/${editingTask.id}`, payload);
      } else {
        await api.post('/tasks', payload);
      }

      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save task.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.topNav, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.topNavTitle}>
          {editingTask ? `Edit ${editingTask.taskNumber}` : 'Create Task'}
        </Text>
        <View style={{ width: 50 }} />
      </View>

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Task Title *</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter task title"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Enter description"
        multiline
        numberOfLines={3}
        value={description}
        onChangeText={setDescription}
      />

      <Text style={styles.label}>Priority</Text>
      <View style={styles.priorityRow}>
        {PRIORITIES.map((p) => {
          const active = priority === p.value;
          return (
            <TouchableOpacity
              key={p.value}
              style={[styles.priorityTile, active && styles.priorityTileActive]}
              onPress={() => setPriority(p.value)}
            >
              <Text style={[styles.priorityText, active && styles.priorityTextActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.label}>Assignee (Employee List)</Text>
      <TouchableOpacity
        style={styles.selectorBtn}
        onPress={() => setShowAssigneeModal(true)}
      >
        <Text style={selectedEmployee ? styles.selectorText : styles.selectorPlaceholder}>
          {selectedEmployee
            ? `${selectedEmployee.fullName} (${selectedEmployee.employeeCode})`
            : 'Select employee'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.label}>Due Date</Text>
      <View style={styles.dateRow}>
        <TouchableOpacity
          style={[styles.selectorBtn, { flex: 1 }]}
          onPress={() => setShowDatePicker(true)}
        >
          <Text style={dueDate ? styles.selectorText : styles.selectorPlaceholder}>
            {dueDate
              ? dueDate.toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : 'Select due date'}
          </Text>
        </TouchableOpacity>
        {dueDate && (
          <TouchableOpacity style={styles.clearDateBtn} onPress={() => setDueDate(null)}>
            <Text style={styles.clearDateText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      <CalendarModal
        visible={showDatePicker}
        selectedDate={dueDate}
        minimumDate={new Date()}
        onSelect={(date) => setDueDate(date)}
        onClear={() => setDueDate(null)}
        onClose={() => setShowDatePicker(false)}
      />

      <Text style={styles.label}>Instructions (Optional)</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Optional instructions..."
        multiline
        numberOfLines={3}
        value={instructions}
        onChangeText={setInstructions}
      />

      <TouchableOpacity
        style={[styles.saveBtn, saving && { opacity: 0.6 }]}
        disabled={saving}
        onPress={handleSave}
      >
        <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Task'}</Text>
      </TouchableOpacity>
      </ScrollView>

      {/* Assignee Picker Modal */}
      <Modal visible={showAssigneeModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Assignee</Text>
              <TouchableOpacity onPress={() => setShowAssigneeModal(false)}>
                <Text style={styles.closeText}>Close</Text>
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.searchInput}
              placeholder="Search by name or code..."
              value={employeeSearch}
              onChangeText={setEmployeeSearch}
            />

            <FlatList
              data={filteredEmployees}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.employeeRow}
                  onPress={() => {
                    setAssigneeId(item.id);
                    setShowAssigneeModal(false);
                  }}
                >
                  <Text style={styles.employeeName}>{item.fullName}</Text>
                  <Text style={styles.employeeMeta}>
                    {item.employeeCode}
                    {item.department?.name ? ` • ${item.department.name}` : ''}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F1F5F9' },
  topNav: {
    backgroundColor: '#0B3B75',
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  topNavTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 36 },
  label: { fontSize: 13, fontWeight: '700', color: '#334155', marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  textArea: { minHeight: 84, textAlignVertical: 'top' },
  priorityRow: { flexDirection: 'row', gap: 10 },
  priorityTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  priorityTileActive: { backgroundColor: '#EFF6FF', borderColor: '#0B3B75' },
  priorityText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  priorityTextActive: { color: '#0B3B75', fontWeight: '700' },
  selectorBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  selectorText: { fontSize: 14, color: '#0F172A', fontWeight: '500' },
  selectorPlaceholder: { fontSize: 14, color: '#94A3B8' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  clearDateBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
  },
  clearDateText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  saveBtn: {
    backgroundColor: '#0B3B75',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '75%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  closeText: { fontSize: 14, fontWeight: '700', color: '#0B3B75' },
  searchInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
    fontSize: 14,
  },
  employeeRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  employeeName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  employeeMeta: { fontSize: 12, color: '#64748B', marginTop: 2 },
});
