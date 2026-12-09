import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Phone, Pencil, Trash2 } from 'lucide-react-native';
import { AVATAR_PALETTES, C, getInitials } from '@/constants/appTheme';

export function RoleBadge({ role }) {
  const isOwner = role === 'owner';
  return (
    <View
      style={[
        s.roleBadge,
        {
          backgroundColor: isOwner ? C.caramelBg : C.slateBg,
          borderColor: isOwner ? C.caramelBorder : '#E2E6F0',
        },
      ]}
    >
      <Text style={[s.roleBadgeText, { color: isOwner ? C.caramelText : C.slateText }]}>
        {isOwner ? 'Owner' : 'Staff'}
      </Text>
    </View>
  );
}

export function DeptChip({ dept }) {
  if (!dept) return null;
  return (
    <View style={s.deptChip}>
      <Text style={s.deptChipText}>{dept}</Text>
    </View>
  );
}

export function EmployeeCard({ item, index, onPress, onEdit, onDelete }) {
  const initials = getInitials(item.name);
  const gradient = AVATAR_PALETTES[index % AVATAR_PALETTES.length];

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index * 40, 220)).duration(380).springify()}
      style={s.empCard}
    >
      <TouchableOpacity
        style={s.cardTopRow}
        onPress={() => onPress?.(item)}
        activeOpacity={0.75}
        disabled={!onPress}
      >
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.avatar}
        >
          <Text style={s.avatarText}>{initials}</Text>
        </LinearGradient>

        <View style={s.empInfo}>
          <Text style={s.empName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={s.empUsername} numberOfLines={1}>
            @{item.username}
            {item.designation ? ` • ${item.designation}` : ''}
          </Text>

          <View style={s.empMeta}>
            <DeptChip dept={item.department} />
            {item.phoneNumber ? (
              <View style={s.phoneWrap}>
                <Phone size={10} color={C.textSub} style={{ marginRight: 3 }} />
                <Text style={s.empPhone} numberOfLines={1}>
                  {item.phoneNumber}
                </Text>
              </View>
            ) : null}
            <View
              style={[
                s.phoneWrap,
                {
                  backgroundColor:
                    item.salaryType === 'project_based' ? C.infoBg : C.caramelBg,
                  paddingHorizontal: 7,
                  paddingVertical: 2,
                  borderRadius: 6,
                },
              ]}
            >
              <Text
                style={{
                  fontFamily: 'Outfit-Medium',
                  fontSize: 10.5,
                  color:
                    item.salaryType === 'project_based' ? C.info : C.caramelText,
                }}
              >
                {item.salaryType === 'project_based'
                  ? 'Project Based'
                  : `Fixed • ₹${Number(item.salaryAmount || 0).toLocaleString('en-IN')}`}
              </Text>
            </View>
          </View>
        </View>

        <View style={s.roleCol}>
          <RoleBadge role={item.role} />
        </View>
      </TouchableOpacity>

      <View style={s.cardActionDivider} />
      <View style={s.cardActionRow}>
        <TouchableOpacity
          style={s.actionBtnEdit}
          onPress={() => onEdit(item)}
          activeOpacity={0.75}
        >
          <Pencil size={12} color={C.caramelText} style={{ marginRight: 4 }} />
          <Text style={s.actionBtnEditText}>Edit Member</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.actionBtnDelete}
          onPress={() => onDelete(item)}
          activeOpacity={0.75}
        >
          <Trash2 size={12} color={C.danger} style={{ marginRight: 4 }} />
          <Text style={s.actionBtnDeleteText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

export function EmployeeTile({ item, index, onPress, onEdit, onDelete }) {
  const initials = getInitials(item.name);
  const gradient = AVATAR_PALETTES[index % AVATAR_PALETTES.length];

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index * 40, 220)).duration(350)}
      style={s.tileCard}
    >
      <TouchableOpacity onPress={() => onPress?.(item)} activeOpacity={0.75} disabled={!onPress}>
        <View style={s.tileTop}>
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.tileAvatar}
        >
          <Text style={s.tileAvatarText}>{initials}</Text>
        </LinearGradient>
        <RoleBadge role={item.role} />
      </View>

      <Text style={s.tileName} numberOfLines={1}>
        {item.name}
      </Text>
      <Text style={s.tileUser} numberOfLines={1}>
        @{item.username}
      </Text>

        <View style={s.tileMetaRow}>
          <DeptChip dept={item.department} />
        </View>
      </TouchableOpacity>

      <View style={s.tileFooter}>
        <Text style={s.tilePhone} numberOfLines={1}>
          {item.phoneNumber || '—'}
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
    </Animated.View>
  );
}

export function getEmployeeTableColumns({ onEdit, onDelete }) {
  return [
    {
      key: 'member',
      title: 'Member',
      width: 155,
      render: (item) => (
        <View>
          <Text style={s.tablePrimary} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={s.tableSub} numberOfLines={1}>
            @{item.username}
          </Text>
        </View>
      ),
    },
    {
      key: 'role',
      title: 'Role',
      width: 96,
      render: (item) => <RoleBadge role={item.role} />,
    },
    {
      key: 'department',
      title: 'Department',
      width: 115,
      render: (item) => (
        <Text style={s.tablePrimary} numberOfLines={1}>
          {item.department || '—'}
        </Text>
      ),
    },
    {
      key: 'phone',
      title: 'Phone',
      width: 120,
      render: (item) => (
        <Text style={s.tableSub} numberOfLines={1}>
          {item.phoneNumber || '—'}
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
  empCard: {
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
  cardTopRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: 'Outfit-Bold', fontSize: 16, color: '#FFFFFF', letterSpacing: 0.5 },
  empInfo: { flex: 1, minWidth: 0, gap: 2 },
  empName: { fontFamily: 'Outfit-Bold', fontSize: 15.5, color: C.text },
  empUsername: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  empMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  deptChip: { backgroundColor: C.borderLight, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2 },
  deptChipText: { fontFamily: 'Outfit-Medium', fontSize: 10.5, color: C.slateText },
  phoneWrap: { flexDirection: 'row', alignItems: 'center' },
  empPhone: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textSub },
  roleCol: { alignItems: 'flex-end', justifyContent: 'center', flexShrink: 0 },
  roleBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 10, borderWidth: 1 },
  roleBadgeText: { fontFamily: 'Outfit-SemiBold', fontSize: 11 },
  cardActionDivider: { height: 1, backgroundColor: C.borderLight, marginVertical: 11 },
  cardActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  actionBtnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actionBtnEditText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
  actionBtnDelete: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.dangerBg,
    borderWidth: 1,
    borderColor: C.dangerBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  actionBtnDeleteText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.danger },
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
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, gap: 4 },
  tileAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tileAvatarText: { fontFamily: 'Outfit-Bold', fontSize: 13, color: '#FFFFFF' },
  tileName: { fontFamily: 'Outfit-Bold', fontSize: 14.5, color: C.text },
  tileUser: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub, marginTop: 1 },
  tileMetaRow: { flexDirection: 'row', marginTop: 8, minHeight: 22 },
  tileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
  },
  tilePhone: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.textSub, flex: 1, paddingRight: 4 },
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
  tableSub: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textSub, marginTop: 1 },
});
