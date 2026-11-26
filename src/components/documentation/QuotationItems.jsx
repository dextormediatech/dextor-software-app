import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  FileSpreadsheet,
  Building2,
  Briefcase,
  Calendar,
  Download,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { C, formatAmount, formatDisplayDate } from '@/constants/appTheme';

function getOneTimeTotal(quotation) {
  const items = Array.isArray(quotation?.items) ? quotation.items : [];
  if (items.length === 0) return Number(quotation?.totalAmount) || 0;
  return items
    .filter((it) => (it.billing || 'One-Time').trim().toLowerCase() === 'one-time')
    .reduce((sum, it) => {
      const n = Number(it.amount);
      return sum + (!Number.isNaN(n) ? n : 0);
    }, 0);
}

export function QuotationCard({ item, index, onPress, onSharePdf, onEdit, onDelete }) {
  const client = item.clientDetails || {};
  const itemCount = Array.isArray(item.items) ? item.items.length : 0;
  const oneTimeTotal = getOneTimeTotal(item);

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index * 45, 250)).duration(380)}>
      <TouchableOpacity style={s.card} onPress={() => onPress(item)} activeOpacity={0.88}>
        <View style={s.cardTop}>
          <View style={s.iconBox}>
            <FileSpreadsheet size={20} color={C.caramelText} strokeWidth={2} />
          </View>

          <View style={s.cardInfo}>
            <View style={s.numRow}>
              <Text style={s.qNum}>{item.quotationNumber}</Text>
              <View style={s.statusPill}>
                <Text style={s.statusText}>{item.status || 'Sent'}</Text>
              </View>
            </View>
            <Text style={s.qTitle} numberOfLines={1}>
              {item.title}
            </Text>
          </View>
        </View>

        <View style={s.metaBox}>
          <View style={s.metaRow}>
            <Building2 size={12} color={C.textMuted} style={{ marginRight: 6 }} />
            <Text style={s.metaText} numberOfLines={1}>
              {client.organizationName} ({client.clientName})
            </Text>
          </View>
          <View style={s.metaRow}>
            <Briefcase size={12} color={C.coralText} style={{ marginRight: 6 }} />
            <Text style={s.serviceText} numberOfLines={1}>
              {item.serviceName} · {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </Text>
          </View>
        </View>

        <View style={s.cardFooter}>
          <View>
            <Text style={s.amountVal}>{formatAmount(oneTimeTotal) || '₹ 0'}</Text>
            <View style={s.dateRow}>
              <Calendar size={11} color={C.textMuted} style={{ marginRight: 4 }} />
              <Text style={s.dateText}>{formatDisplayDate(item.createdAt)}</Text>
            </View>
          </View>

          <View style={s.actions}>
            <TouchableOpacity
              style={s.pdfBtn}
              onPress={() => onSharePdf(item)}
              activeOpacity={0.75}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Download size={14} color={C.caramelText} style={{ marginRight: 4 }} />
              <Text style={s.pdfBtnText}>PDF</Text>
            </TouchableOpacity>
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

export function QuotationTile({ item, index, onPress, onSharePdf, onEdit, onDelete }) {
  const client = item.clientDetails || {};
  const oneTimeTotal = getOneTimeTotal(item);

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index * 40, 220)).duration(350)}>
      <TouchableOpacity style={s.tileCard} onPress={() => onPress(item)} activeOpacity={0.88}>
        <View style={s.tileTop}>
          <View style={s.tileIconBox}>
            <FileSpreadsheet size={16} color={C.caramelText} />
          </View>
          <View style={s.statusPill}>
            <Text style={s.statusText}>{item.status || 'Sent'}</Text>
          </View>
        </View>

        <Text style={s.tileTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={s.tileOrg} numberOfLines={1}>
          {client.organizationName}
        </Text>

        <View style={s.tileFooter}>
          <Text style={s.tileAmount} numberOfLines={1}>
            {formatAmount(oneTimeTotal) || '₹ 0'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 5 }}>
            <TouchableOpacity
              style={s.tileActionBtn}
              onPress={() => onSharePdf(item)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Download size={12} color={C.caramelText} />
            </TouchableOpacity>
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

export function getQuotationTableColumns({ onSharePdf, onEdit, onDelete }) {
  return [
    {
      key: 'title',
      title: 'Quotation',
      width: 170,
      render: (item) => (
        <View>
          <Text style={s.tablePrimary} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={s.tableSub} numberOfLines={1}>
            {item.quotationNumber}
          </Text>
        </View>
      ),
    },
    {
      key: 'client',
      title: 'Client',
      width: 145,
      render: (item) => (
        <Text style={s.tablePrimary} numberOfLines={1}>
          {item.clientDetails?.organizationName || '—'}
        </Text>
      ),
    },
    {
      key: 'amount',
      title: 'Total',
      width: 110,
      render: (item) => (
        <Text style={s.tableAmount} numberOfLines={1}>
          {formatAmount(getOneTimeTotal(item)) || '₹ 0'}
        </Text>
      ),
    },
    {
      key: 'actions',
      title: 'Actions',
      width: 118,
      align: 'right',
      render: (item) => (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TouchableOpacity style={s.tileActionBtn} onPress={() => onSharePdf(item)}>
            <Download size={12} color={C.caramelText} />
          </TouchableOpacity>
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
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1 },
  numRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  qNum: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5, color: C.caramelText },
  statusPill: {
    backgroundColor: C.slateBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusText: { fontFamily: 'Outfit-SemiBold', fontSize: 10.5, color: C.slateText },
  qTitle: { fontFamily: 'Outfit-Bold', fontSize: 15.5, color: C.text, marginTop: 2 },
  metaBox: {
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
    gap: 5,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.text, flex: 1 },
  serviceText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.coralText, flex: 1 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
  },
  amountVal: { fontFamily: 'Outfit-Bold', fontSize: 16, color: C.text },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  dateText: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textMuted },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    paddingHorizontal: 11,
    height: 34,
    borderRadius: 10,
  },
  pdfBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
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
  },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  tileIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.text },
  tileOrg: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub, marginTop: 2 },
  tileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: C.borderLight,
  },
  tileAmount: { fontFamily: 'Outfit-Bold', fontSize: 12.5, color: C.text, flex: 1 },
  tileActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tablePrimary: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text },
  tableSub: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textSub },
  tableAmount: { fontFamily: 'Outfit-Bold', fontSize: 12.5, color: C.coralText },
});
