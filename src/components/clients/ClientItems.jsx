import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Building2,
  User,
  Phone,
  Mail,
  FolderKanban,
  Repeat,
  Calendar,
  Pencil,
  Trash2,
  CheckCircle2,
  PauseCircle,
} from 'lucide-react-native';
import { C, formatAmount, formatDisplayDate } from '@/constants/appTheme';
import ClientAvatar from './ClientAvatar';

const formatProjectCount = (count) => {
  const n = Number(count) || 0;
  return `${n} ${n === 1 ? 'Project' : 'Projects'}`;
};

export function ClientCard({ item, index, onPress, onEdit, onDelete }) {
  const active = item.isActive !== false;
  const amountFormatted = formatAmount(item.projectAmount);
  const frequencyLabel =
    item.recurring_frequency === 'Quaterly' ? 'Quarterly' : item.recurring_frequency;

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index * 45, 250)).duration(380)}>
      <TouchableOpacity style={s.card} onPress={() => onPress(item)} activeOpacity={0.88}>
        <View style={s.cardTop}>
          <ClientAvatar
            logo={item.clientLogo}
            name={item.organizationName}
            index={index}
            size={46}
            radius={14}
            fontSize={16}
          />

          <View style={s.cardIdentity}>
            <Text style={s.orgName} numberOfLines={1}>
              {item.organizationName}
            </Text>
            <View style={s.subRow}>
              <View style={s.typePill}>
                <Building2 size={10} color={C.slateText} style={{ marginRight: 4 }} />
                <Text style={s.typeText} numberOfLines={1}>
                  {item.organizationType}
                </Text>
              </View>
              <View
                style={[
                  s.statusBadge,
                  {
                    backgroundColor: active ? C.emeraldBg : C.borderLight,
                    borderColor: active ? C.emeraldBorder : C.border,
                  },
                ]}
              >
                {active ? (
                  <CheckCircle2 size={10} color={C.emerald} style={{ marginRight: 4 }} />
                ) : (
                  <PauseCircle size={10} color={C.textSub} style={{ marginRight: 4 }} />
                )}
                <Text style={[s.statusBadgeText, { color: active ? C.emerald : C.textSub }]}>
                  {active ? 'Active' : 'Paused'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.detailBox}>
          <View style={s.serviceTag}>
            <FolderKanban size={12} color={C.coralText} style={{ marginRight: 6 }} />
            <Text style={s.serviceText} numberOfLines={1}>
              {formatProjectCount(item.projectsCount)}
            </Text>
          </View>

          <View style={s.contactList}>
            <View style={s.contactRow}>
              <User size={12} color={C.textMuted} style={{ marginRight: 6 }} />
              <Text style={s.contactText} numberOfLines={1}>
                {item.clientName}
              </Text>
              <Text style={s.dotSep}>•</Text>
              <Phone size={11} color={C.textMuted} style={{ marginRight: 4 }} />
              <Text style={s.contactText}>{item.clientPhone}</Text>
            </View>

            {item.clientEmail ? (
              <View style={s.contactRow}>
                <Mail size={12} color={C.textMuted} style={{ marginRight: 6 }} />
                <Text style={s.contactEmail} numberOfLines={1}>
                  {item.clientEmail}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={s.cardFooter}>
          <View style={s.footerLeft}>
            <View style={s.metaPills}>
              {amountFormatted ? (
                <View style={s.amountPill}>
                  <Text style={s.amountText}>{amountFormatted}</Text>
                </View>
              ) : null}

              <View
                style={[
                  s.billingPill,
                  {
                    backgroundColor: item.isRecurringService ? C.caramelBg : C.slateBg,
                    borderColor: item.isRecurringService ? C.caramelBorder : '#E2E6F0',
                  },
                ]}
              >
                {item.isRecurringService ? (
                  <Repeat size={10} color={C.caramelText} style={{ marginRight: 4 }} />
                ) : null}
                <Text
                  style={[
                    s.billingText,
                    { color: item.isRecurringService ? C.caramelText : C.slateText },
                  ]}
                >
                  {item.isRecurringService ? frequencyLabel || 'Recurring' : 'One-Time'}
                </Text>
              </View>
            </View>

            <View style={s.dateRow}>
              <Calendar size={11} color={C.textMuted} style={{ marginRight: 4 }} />
              <Text style={s.dateText}>
                Onboarded {formatDisplayDate(item.onboardingDate)}
              </Text>
            </View>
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

export function ClientTile({ item, index, onPress, onEdit, onDelete }) {
  const active = item.isActive !== false;
  const amountFormatted = formatAmount(item.projectAmount);

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index * 40, 220)).duration(350)}>
      <TouchableOpacity style={s.tileCard} onPress={() => onPress(item)} activeOpacity={0.88}>
        <View style={s.tileTop}>
          <ClientAvatar
            logo={item.clientLogo}
            name={item.organizationName}
            index={index}
            size={38}
            radius={11}
            fontSize={14}
          />
          <View
            style={[
              s.tileStatusDot,
              { backgroundColor: active ? C.emerald : C.textMuted },
            ]}
          />
        </View>

        <Text style={s.tileOrgName} numberOfLines={1}>
          {item.organizationName}
        </Text>
        <Text style={s.tileContact} numberOfLines={1}>
          {item.clientName}
        </Text>

        <View style={s.tileServicePill}>
          <Text style={s.tileServiceText} numberOfLines={1}>
            {formatProjectCount(item.projectsCount)}
          </Text>
        </View>

        <View style={s.tileFooter}>
          <Text style={s.tileAmount} numberOfLines={1}>
            {amountFormatted || (item.isRecurringService ? 'Retainer' : 'One-Time')}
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

export function getClientTableColumns({ onEdit, onDelete }) {
  return [
    {
      key: 'org',
      title: 'Organization',
      width: 170,
      render: (item, index) => (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ClientAvatar
            logo={item.clientLogo}
            name={item.organizationName}
            index={index}
            size={28}
            radius={8}
            fontSize={10}
          />
          <View style={{ flex: 1 }}>
            <Text style={s.tablePrimary} numberOfLines={1}>
              {item.organizationName}
            </Text>
            <Text style={s.tableSub} numberOfLines={1}>
              {item.organizationType}
            </Text>
          </View>
        </View>
      ),
    },
    {
      key: 'contact',
      title: 'Contact',
      width: 150,
      render: (item) => (
        <View>
          <Text style={s.tablePrimary} numberOfLines={1}>
            {item.clientName}
          </Text>
          <Text style={s.tableSub} numberOfLines={1}>
            {item.clientPhone}
          </Text>
        </View>
      ),
    },
    {
      key: 'projects',
      title: 'Projects',
      width: 115,
      render: (item) => (
        <Text style={s.tableService} numberOfLines={1}>
          {formatProjectCount(item.projectsCount)}
        </Text>
      ),
    },
    {
      key: 'billing',
      title: 'Billing',
      width: 120,
      render: (item) => (
        <View>
          <Text style={s.tablePrimary}>{formatAmount(item.projectAmount) || '—'}</Text>
          <Text style={s.tableSub}>
            {item.isRecurringService
              ? item.recurring_frequency === 'Quaterly'
                ? 'Quarterly'
                : item.recurring_frequency || 'Recurring'
              : 'One-Time'}
          </Text>
        </View>
      ),
    },
    {
      key: 'status',
      title: 'Status',
      width: 86,
      render: (item) => {
        const active = item.isActive !== false;
        return (
          <View
            style={[
              s.statusBadge,
              {
                alignSelf: 'flex-start',
                backgroundColor: active ? C.emeraldBg : C.borderLight,
                borderColor: active ? C.emeraldBorder : C.border,
              },
            ]}
          >
            <Text style={[s.statusBadgeText, { color: active ? C.emerald : C.textSub }]}>
              {active ? 'Active' : 'Paused'}
            </Text>
          </View>
        );
      },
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
  cardIdentity: { flex: 1 },
  orgName: { fontFamily: 'Outfit-Bold', fontSize: 16, color: C.text },
  subRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.slateBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  typeText: { fontFamily: 'Outfit-Medium', fontSize: 11, color: C.slateText },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeText: { fontFamily: 'Outfit-SemiBold', fontSize: 10.5 },
  detailBox: {
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
    gap: 8,
  },
  serviceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: C.coralBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  serviceText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.coralText },
  contactList: { gap: 4 },
  contactRow: { flexDirection: 'row', alignItems: 'center' },
  contactText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.text },
  dotSep: { marginHorizontal: 6, color: C.textMuted, fontSize: 12 },
  contactEmail: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub, flex: 1 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
  },
  footerLeft: { flex: 1, gap: 6, paddingRight: 10 },
  metaPills: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  amountPill: { backgroundColor: '#F3F5F9', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  amountText: { fontFamily: 'Outfit-Bold', fontSize: 11.5, color: C.text },
  billingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  billingText: { fontFamily: 'Outfit-SemiBold', fontSize: 11 },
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
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  tileStatusDot: { width: 8, height: 8, borderRadius: 4 },
  tileOrgName: { fontFamily: 'Outfit-Bold', fontSize: 14.5, color: C.text },
  tileContact: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub, marginTop: 2 },
  tileServicePill: {
    alignSelf: 'flex-start',
    backgroundColor: C.coralBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    marginTop: 8,
  },
  tileServiceText: { fontFamily: 'Outfit-SemiBold', fontSize: 10.5, color: C.coralText },
  tileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
  },
  tileAmount: { fontFamily: 'Outfit-Bold', fontSize: 12, color: C.text, flex: 1, paddingRight: 4 },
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
  tableService: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.coralText },
});
