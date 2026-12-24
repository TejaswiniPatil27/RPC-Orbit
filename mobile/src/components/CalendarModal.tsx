import React, { useEffect, useMemo, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface CalendarPickerCardProps {
  visible?: boolean;
  selectedDate: Date | null;
  minimumDate?: Date;
  onSelect: (date: Date) => void;
  onClear?: () => void;
  onClose: () => void;
  title?: string;
}

interface CalendarModalProps extends CalendarPickerCardProps {
  visible: boolean;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const CalendarPickerCard: React.FC<CalendarPickerCardProps> = ({
  visible = true,
  selectedDate,
  minimumDate,
  onSelect,
  onClear,
  onClose,
  title = 'Select Due Date',
}) => {
  const initial = selectedDate || new Date();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  useEffect(() => {
    if (visible) {
      const base = selectedDate || new Date();
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
    }
  }, [visible, selectedDate]);

  const today = useMemo(() => new Date(), []);
  const minDay = useMemo(() => {
    if (!minimumDate) return null;
    return new Date(minimumDate.getFullYear(), minimumDate.getMonth(), minimumDate.getDate());
  }, [minimumDate]);

  const canGoPrevMonth = useMemo(() => {
    if (!minDay) return true;
    const lastDayOfPrevMonth = new Date(viewYear, viewMonth, 0);
    return lastDayOfPrevMonth >= minDay;
  }, [minDay, viewYear, viewMonth]);

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const list: (number | null)[] = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      list.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      list.push(d);
    }
    while (list.length % 7 !== 0) {
      list.push(null);
    }
    return list;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayPress = (day: number) => {
    const picked = new Date(viewYear, viewMonth, day, 12, 0, 0, 0);
    onSelect(picked);
    onClose();
  };

  const handleTodayPress = () => {
    const now = new Date();
    const picked = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
    onSelect(picked);
    onClose();
  };

  return (
    <TouchableOpacity style={styles.card} activeOpacity={1} onPress={() => {}}>
          {/* Title */}
          <View style={styles.topRow}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Month Switcher */}
          <View style={styles.monthBar}>
            <TouchableOpacity
              style={[styles.navBtn, !canGoPrevMonth && styles.navBtnDisabled]}
              disabled={!canGoPrevMonth}
              onPress={goPrevMonth}
            >
              <Text style={[styles.navBtnText, !canGoPrevMonth && styles.navBtnTextDisabled]}>
                ‹
              </Text>
            </TouchableOpacity>
            <Text style={styles.monthLabel}>
              {MONTHS[viewMonth]} {viewYear}
            </Text>
            <TouchableOpacity style={styles.navBtn} onPress={goNextMonth}>
              <Text style={styles.navBtnText}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Weekday Headers */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((day) => (
              <View key={day} style={styles.weekCell}>
                <Text style={styles.weekText}>{day}</Text>
              </View>
            ))}
          </View>

          {/* Calendar Grid */}
          <View style={styles.grid}>
            {cells.map((day, idx) => {
              if (day === null) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }

              const cellDate = new Date(viewYear, viewMonth, day);
              const isSelected = selectedDate ? isSameDay(cellDate, selectedDate) : false;
              const isToday = isSameDay(cellDate, today);
              const isDisabled = minDay ? cellDate < minDay : false;

              return (
                <TouchableOpacity
                  key={`day-${day}`}
                  style={styles.dayCell}
                  activeOpacity={0.75}
                  disabled={isDisabled}
                  onPress={() => handleDayPress(day)}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      isToday && !isSelected && styles.todayCircle,
                      isSelected && styles.selectedCircle,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isToday && !isSelected && styles.todayText,
                        isSelected && styles.selectedText,
                        isDisabled && styles.disabledText,
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.todayBtn} onPress={handleTodayPress}>
              <Text style={styles.todayBtnText}>Today</Text>
            </TouchableOpacity>

            <View style={styles.footerRight}>
              {selectedDate && onClear && (
                <TouchableOpacity
                  style={styles.clearBtn}
                  onPress={() => {
                    onClear();
                    onClose();
                  }}
                >
                  <Text style={styles.clearBtnText}>Clear</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
    </TouchableOpacity>
  );
};

export const CalendarModal: React.FC<CalendarModalProps> = ({
  visible,
  ...rest
}) => (
  <Modal visible={visible} animationType="fade" transparent onRequestClose={rest.onClose}>
    <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={rest.onClose}>
      <CalendarPickerCard visible={visible} {...rest} />
    </TouchableOpacity>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748B',
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 12,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0B3B75',
    lineHeight: 22,
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnTextDisabled: {
    color: '#94A3B8',
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekCell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  dayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayCircle: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#0B3B75',
  },
  selectedCircle: {
    backgroundColor: '#0B3B75',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0F172A',
  },
  todayText: {
    color: '#0B3B75',
    fontWeight: '700',
  },
  selectedText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  disabledText: {
    color: '#CBD5E1',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginTop: 12,
    paddingTop: 12,
  },
  todayBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  todayBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0B3B75',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  clearBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
});
