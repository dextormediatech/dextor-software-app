import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { C, getTodayIso } from '@/constants/appTheme';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseIsoDate(iso) {
  if (!iso) return new Date();
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function toIsoDate(year, month, day) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function formatReadable(iso) {
  const d = parseIsoDate(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function DatePickerField({
  label,
  value,
  onChange,
  required,
  error,
}) {
  const todayIso = getTodayIso();
  const activeIso = value || todayIso;
  const activeDate = parseIsoDate(activeIso);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [viewYear, setViewYear] = useState(activeDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(activeDate.getMonth());

  const openPicker = () => {
    const base = parseIsoDate(activeIso);
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    setPickerOpen(true);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(d);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handleSelectDay = (day) => {
    const iso = toIsoDate(viewYear, viewMonth, day);
    onChange(iso);
    setPickerOpen(false);
  };

  const isToday = activeIso === todayIso;

  return (
    <View style={s.fieldWrap}>
      <View style={s.labelRow}>
        <Text style={s.label}>
          {label}
          {required ? <Text style={{ color: C.coral }}> *</Text> : null}
        </Text>
        {!isToday ? (
          <TouchableOpacity
            onPress={() => onChange(todayIso)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Text style={s.quickToday}>Set Today</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity
        style={[s.trigger, error && s.triggerError]}
        onPress={openPicker}
        activeOpacity={0.8}
      >
        <Calendar size={15} color={C.caramelText} style={{ marginRight: 9 }} />
        <Text style={s.triggerText}>{formatReadable(activeIso)}</Text>
        {isToday ? (
          <View style={s.todayBadge}>
            <Text style={s.todayBadgeText}>Today</Text>
          </View>
        ) : null}
      </TouchableOpacity>

      {error ? <Text style={s.errorText}>{error}</Text> : null}

      {/* Calendar Modal */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={s.modalOverlay}>
          <TouchableOpacity
            style={s.modalBackdrop}
            activeOpacity={1}
            onPress={() => setPickerOpen(false)}
          />

          <View style={s.calendarCard}>
            <View style={s.calHeader}>
              <Text style={s.calTitle}>Select Date</Text>
              <TouchableOpacity
                onPress={() => setPickerOpen(false)}
                style={s.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={15} color={C.textSub} />
              </TouchableOpacity>
            </View>

            {/* Month Navigator */}
            <View style={s.monthNav}>
              <TouchableOpacity onPress={prevMonth} style={s.navArrow} activeOpacity={0.75}>
                <ChevronLeft size={18} color={C.text} />
              </TouchableOpacity>
              <Text style={s.monthLabel}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </Text>
              <TouchableOpacity onPress={nextMonth} style={s.navArrow} activeOpacity={0.75}>
                <ChevronRight size={18} color={C.text} />
              </TouchableOpacity>
            </View>

            {/* Weekday Row */}
            <View style={s.weekRow}>
              {WEEK_DAYS.map((wd) => (
                <View key={wd} style={s.weekCell}>
                  <Text style={s.weekText}>{wd}</Text>
                </View>
              ))}
            </View>

            {/* Days Grid */}
            <View style={s.daysGrid}>
              {calendarCells.map((day, idx) => {
                if (!day) {
                  return <View key={`empty-${idx}`} style={s.dayCell} />;
                }
                const cellIso = toIsoDate(viewYear, viewMonth, day);
                const selected = cellIso === activeIso;
                const cellIsToday = cellIso === todayIso;

                return (
                  <TouchableOpacity
                    key={cellIso}
                    style={[
                      s.dayCell,
                      cellIsToday && !selected && s.dayCellToday,
                      selected && s.dayCellSelected,
                    ]}
                    onPress={() => handleSelectDay(day)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        s.dayText,
                        cellIsToday && !selected && s.dayTextToday,
                        selected && s.dayTextSelected,
                      ]}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={s.calFooter}>
              <TouchableOpacity
                style={s.todayActionBtn}
                onPress={() => {
                  onChange(todayIso);
                  setPickerOpen(false);
                }}
                activeOpacity={0.8}
              >
                <Text style={s.todayActionText}>Select Today</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  fieldWrap: { marginBottom: 14 },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.text,
  },
  quickToday: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12,
    color: C.caramelText,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.inputBg,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: C.border,
    paddingHorizontal: 13,
    height: 46,
  },
  triggerError: {
    borderColor: C.coral,
    backgroundColor: '#FFF9F8',
  },
  triggerText: {
    flex: 1,
    fontFamily: 'Outfit-Medium',
    fontSize: 14,
    color: C.text,
  },
  todayBadge: {
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  todayBadgeText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.caramelText,
  },
  errorText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11.5,
    color: C.coral,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(17, 22, 37, 0.45)',
  },
  calendarCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: C.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 12,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  calTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 17,
    color: C.text,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: C.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.inputBg,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 12,
  },
  navArrow: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
  monthLabel: {
    fontFamily: 'Outfit-Bold',
    fontSize: 14.5,
    color: C.text,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekCell: {
    width: '14.285%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11.5,
    color: C.textMuted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  dayCellToday: {
    borderWidth: 1.5,
    borderColor: C.caramel,
  },
  dayCellSelected: {
    backgroundColor: C.caramel,
  },
  dayText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13.5,
    color: C.text,
  },
  dayTextToday: {
    fontFamily: 'Outfit-Bold',
    color: C.caramelText,
  },
  dayTextSelected: {
    fontFamily: 'Outfit-Bold',
    color: '#FFFFFF',
  },
  calFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
    alignItems: 'center',
  },
  todayActionBtn: {
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 16,
  },
  todayActionText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.caramelText,
  },
});
