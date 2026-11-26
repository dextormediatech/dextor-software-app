import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {
  HandHelping,
  Layers,
  FileText,
  Calendar,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { AVATAR_PALETTES, C, formatDisplayDate } from '@/constants/appTheme';

export function ServiceCard({ item, index, onPress, onEdit, onDelete }) {
  const palette = AVATAR_PALETTES[index % AVATAR_PALETTES.length];

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index * 45, 250)).duration(380)}>
      <TouchableOpacity style={s.card} onPress={() => onPress(item)} activeOpacity={0.88}>
        <View style={s.cardTop}>
          <LinearGradient
            colors={palette}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.iconBox}
          >
            <HandHelping size={20} color="#FFFFFF" strokeWidth={2.1} />
          </LinearGradient>

          <View style={s.cardInfo}>
            <Text style={s.serviceName} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={s.deptPill}>
              <Layers size={10} color={C.slateText} style={{ marginRight: 4 }} />
              <Text style={s.deptText} numberOfLines={1}>
                {item.department}
              </Text>
            </View>
          </View>
        </View>

        <View style={s.termsBox}>
          <View style={s.termsHeader}>
            <FileText size={11} color={C.caramelText} style={{ marginRight: 5 }} />
            <Text style={s.termsLabel}>Terms & Conditions</Text>
          </View>
          <Text style={s.termsText} numberOfLines={3}>
            {item.terms}
          </Text>
        </View>

        <View style={s.cardFooter}>
          <View style={s.dateRow}>
            <Calendar size={11} color={C.textMuted} style={{ marginRight: 4 }} />
            <Text style={s.dateText}>
              Added {formatDisplayDate(item.createdAt)}
            </Text>
          </View>

          <View style={s.cardActions}>
            <TouchableOpacity
              style={s.editBtn}
              onPress={() => onEdit(item)}
              activeOpacity={0.75}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Pencil size={14} color={C.caramelText} />
            </TouchableOpacity>
            <TouchableOpacity
              style={s.deleteBtn}
              onPress={() => onDelete(item)}
              activeOpacity={0.75}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Trash2 size={14} color={C.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export function ServiceTile({ item, index, onPress, onEdit, onDelete }) {
  const palette = AVATAR_PALETTES[index % AVATAR_PALETTES.length];

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index * 40, 220)).duration(350)}>
      <TouchableOpacity style={s.tileCard} onPress={() => onPress(item)} activeOpacity={0.88}>
        <View style={s.tileTop}>
          <LinearGradient
            colors={palette}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.tileIconBox}
          >
            <HandHelping size={17} color="#FFFFFF" strokeWidth={2.1} />
          </LinearGradient>
          <View style={s.deptPill}>
            <Text style={s.deptText} numberOfLines={1}>
              {item.department}
            </Text>
          </View>
        </View>

        <Text style={s.tileName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={s.tileTerms} numberOfLines={2}>
          {item.terms}
        </Text>

        <View style={s.tileFooter}>
          <Text style={s.tileDate} numberOfLines={1}>
            {formatDisplayDate(item.createdAt)}
          </Text>
          <View style={s.tileActions}>
            <TouchableOpacity
              style={s.tileActionBtn}
              onPress={() => onEdit(item)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Pencil size={12} color={C.caramelText} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.tileActionBtn, { backgroundColor: C.dangerBg }]}
              onPress={() => onDelete(item)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Trash2 size={12} color={C.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export function getServiceTableColumns({ onEdit, onDelete }) {
  return [
    {
      key: 'name',
      title: 'Service',
      width: 165,
      render: (item) => (
        <Text style={s.tablePrimary} numberOfLines={1}>
          {item.name}
        </Text>
      ),
    },
    {
      key: 'department',
      title: 'Department',
      width: 125,
      render: (item) => (
        <View style={[s.deptPill, { alignSelf: 'flex-start' }]}>
          <Text style={s.deptText} numberOfLines={1}>
            {item.department}
          </Text>
        </View>
      ),
    },
    {
      key: 'terms',
      title: 'Terms & Conditions',
      width: 210,
      render: (item) => (
        <Text style={s.tableSub} numberOfLines={2}>
          {item.terms}
        </Text>
      ),
    },
    {
      key: 'actions',
      title: 'Actions',
      width: 88,
      align: 'right',
      render: (item) => (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity style={s.tileActionBtn} onPress={() => onEdit(item)}>
            <Pencil size={12} color={C.caramelText} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.tileActionBtn, { backgroundColor: C.dangerBg }]}
            onPress={() => onDelete(item)}
          >
            <Trash2 size={12} color={C.danger} />
          </TouchableOpacity>
        </View>
      ),
    },
  ];
}

const s = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1, gap: 4 },
  serviceName: { fontFamily: 'Outfit-Bold', fontSize: 16, color: C.text },
  deptPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: C.slateBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  deptText: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.slateText },
  termsBox: {
    marginTop: 12,
    padding: 11,
    backgroundColor: C.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.borderLight,
  },
  termsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  termsLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11,
    color: C.caramelText,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  termsText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.textSub,
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
  },
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  dateText: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textMuted },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 10,
  },
  tileIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileName: { fontFamily: 'Outfit-Bold', fontSize: 14.5, color: C.text },
  tileTerms: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textSub,
    marginTop: 4,
    lineHeight: 16,
    minHeight: 32,
  },
  tileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
  },
  tileDate: { fontFamily: 'Outfit-Regular', fontSize: 10.5, color: C.textMuted, flex: 1 },
  tileActions: { flexDirection: 'row', gap: 6 },
  tileActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tablePrimary: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },
  tableSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub, lineHeight: 16 },
});
