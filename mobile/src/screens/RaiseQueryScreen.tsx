import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createQuery, DepartmentOption, fetchDepartments } from '../api/queries';

export const RaiseQueryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [selectedDept, setSelectedDept] = useState<DepartmentOption | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);

  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchDepartments();
        if (active) setDepartments(list);
      } catch (err: any) {
        Alert.alert(
          'Error',
          err?.response?.data?.message || 'Failed to load departments',
        );
      } finally {
        if (active) setLoadingDepts(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    if (!selectedDept) {
      Alert.alert('Department Required', 'Please select a department.');
      return;
    }
    const trimmed = description.trim();
    if (!trimmed) {
      Alert.alert('Query Required', 'Please enter your query before saving.');
      return;
    }

    setSubmitting(true);
    try {
      await createQuery({
        departmentId: selectedDept.id,
        description: trimmed,
      });
      Alert.alert('Success', 'Your query has been raised successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      const msg = err?.response?.data?.message;
      Alert.alert(
        'Error',
        Array.isArray(msg) ? msg.join('\n') : msg || 'Failed to save query',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Raise Query</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.label}>Select Department</Text>
          <TouchableOpacity
            style={styles.selector}
            activeOpacity={0.75}
            onPress={() => setPickerVisible(true)}
            disabled={loadingDepts}
          >
            {loadingDepts ? (
              <ActivityIndicator size="small" color="#0B3B75" />
            ) : (
              <>
                <Text
                  style={[
                    styles.selectorText,
                    !selectedDept && styles.placeholderText,
                  ]}
                >
                  {selectedDept ? selectedDept.name : 'Choose a department...'}
                </Text>
                <Text style={styles.chevron}>▾</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={[styles.label, { marginTop: 18 }]}>Query</Text>
          <TextInput
            style={styles.textArea}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            placeholder="Describe your query in detail..."
            placeholderTextColor="#94A3B8"
            value={description}
            onChangeText={setDescription}
            maxLength={4000}
          />
          <Text style={styles.charCount}>{description.length}/4000</Text>

          <TouchableOpacity
            style={[styles.saveBtn, submitting && styles.saveBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleSave}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>Save Query</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.myQueriesBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Queries')}
          >
            <Text style={styles.myQueriesBtnText}>My Queries</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Department Picker Modal */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Department</Text>
              <TouchableOpacity onPress={() => setPickerVisible(false)}>
                <Text style={styles.modalClose}>Close</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={departments}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = selectedDept?.id === item.id;
                return (
                  <TouchableOpacity
                    style={[styles.deptRow, isSelected && styles.deptRowSelected]}
                    onPress={() => {
                      setSelectedDept(item);
                      setPickerVisible(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.deptName,
                        isSelected && styles.deptNameSelected,
                      ]}
                    >
                      {item.name}
                    </Text>
                    {isSelected && <Text style={styles.checkMark}>✓</Text>}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <Text style={styles.emptyDepts}>No active departments found.</Text>
              }
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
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
  backBtn: { width: 32, alignItems: 'flex-start' },
  backText: { color: '#FFFFFF', fontSize: 22, fontWeight: '600' },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  scroll: { flex: 1 },
  content: { padding: 16 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
  },
  selector: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectorText: { fontSize: 15, color: '#0F172A', fontWeight: '500' },
  placeholderText: { color: '#94A3B8', fontWeight: '400' },
  chevron: { fontSize: 16, color: '#64748B' },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#F8FAFC',
    fontSize: 15,
    color: '#0F172A',
    minHeight: 150,
  },
  charCount: {
    textAlign: 'right',
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 6,
  },
  saveBtn: {
    marginTop: 20,
    backgroundColor: '#0B3B75',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  myQueriesBtn: {
    marginTop: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  myQueriesBtnText: {
    color: '#0B3B75',
    fontSize: 15,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '65%',
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  modalClose: { fontSize: 14, fontWeight: '600', color: '#0B3B75' },
  deptRow: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deptRowSelected: { backgroundColor: '#EFF6FF', borderRadius: 10 },
  deptName: { fontSize: 15, color: '#1E293B', fontWeight: '500' },
  deptNameSelected: { color: '#0B3B75', fontWeight: '700' },
  checkMark: { fontSize: 16, color: '#0B3B75', fontWeight: '700' },
  emptyDepts: {
    textAlign: 'center',
    color: '#64748B',
    paddingVertical: 24,
    fontSize: 14,
  },
});
