import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  X,
  HandHelping,
  Layers,
  FileText,
  Clock,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { C, formatDisplayDate } from '@/constants/appTheme';

export default function ServiceDetailModal({ service, onClose, onEdit, onDelete }) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={Boolean(service)}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} onPress={onClose} activeOpacity={1} />

        {service ? (
          <Animated.View entering={SlideInDown.duration(280)} style={s.sheet}>
            <View style={s.dragHandle} />

            <View style={s.header}>
              <View style={s.iconBadge}>
                <HandHelping size={24} color={C.caramelText} />
              </View>

              <View style={{ flex: 1, paddingHorizontal: 12 }}>
                <Text style={s.title} numberOfLines={2}>
                  {service.name}
                </Text>
                <View style={s.deptPill}>
                  <Layers size={10} color={C.slateText} style={{ marginRight: 4 }} />
                  <Text style={s.deptText}>{service.department}</Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={onClose}
                style={s.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={16} color={C.textSub} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
              <View style={s.termsCard}>
                <View style={s.termsHeader}>
                  <FileText size={14} color={C.caramelText} style={{ marginRight: 6 }} />
                  <Text style={s.termsTitle}>Service Terms & Conditions</Text>
                </View>
                <Text style={s.termsBody}>{service.terms}</Text>
              </View>

              {service.createdAt ? (
                <View style={s.timestampRow}>
                  <Clock size={12} color={C.textMuted} style={{ marginRight: 5 }} />
                  <Text style={s.timestampText}>
                    Added on {formatDisplayDate(service.createdAt)}
                  </Text>
                </View>
              ) : null}

              <View style={s.footerActions}>
                <TouchableOpacity
                  style={s.editActionBtn}
                  onPress={() => {
                    onClose();
                    onEdit(service);
                  }}
                  activeOpacity={0.85}
                >
                  <Pencil size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={s.editActionText}>Edit Service</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={s.deleteActionBtn}
                  onPress={() => {
                    onClose();
                    onDelete(service);
                  }}
                  activeOpacity={0.85}
                >
                  <Trash2 size={15} color={C.danger} style={{ marginRight: 6 }} />
                  <Text style={s.deleteActionText}>Delete</Text>
                </TouchableOpacity>
              </View>

              <View style={{ height: insets.bottom + 22 }} />
            </ScrollView>
          </Animated.View>
        ) : null}
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(17, 22, 37, 0.45)' },
  sheet: {
    width: '100%',
    maxWidth: 600,
    backgroundColor: C.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
    paddingHorizontal: 22,
    maxHeight: '85%',
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
    marginBottom: 16,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: 'Outfit-Bold', fontSize: 19, color: C.text },
  deptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: C.slateBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 5,
  },
  deptText: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.slateText },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  termsCard: {
    backgroundColor: C.inputBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
  },
  termsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  termsTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 13, color: C.caramelText },
  termsBody: {
    fontFamily: 'Outfit-Regular',
    fontSize: 14,
    color: C.text,
    lineHeight: 21,
  },
  timestampRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  timestampText: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textMuted },
  footerActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  editActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.caramel,
    paddingVertical: 13,
    borderRadius: 13,
  },
  editActionText: { fontFamily: 'Outfit-Bold', fontSize: 14, color: '#FFFFFF' },
  deleteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 13,
  },
  deleteActionText: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.danger },
});
