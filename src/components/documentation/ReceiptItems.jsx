import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  Building2,
  Calendar,
  Share2,
  Trash2,
  Link2,
  CreditCard,
} from 'lucide-react-native';
import { C, formatAmount, formatDisplayDate } from '@/constants/appTheme';

export function ReceiptCard({ item, onPress, onShare, onDelete }) {
  const cd = item.clientDetails || {};
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.topRow}>
        <View style={styles.numPill}>
          <Text style={styles.numText}>{item.receiptNumber || 'REC'}</Text>
        </View>
        {item.invoiceNumber ? (
          <View style={styles.refPill}>
            <Link2 size={11} color={C.textSub} />
            <Text style={styles.refText}>{item.invoiceNumber}</Text>
          </View>
        ) : null}
        <View style={styles.modePill}>
          <CreditCard size={11} color={C.caramelText} />
          <Text style={styles.modeText}>{item.paymentMode || 'Cash'}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Building2 size={14} color={C.textSub} />
        <Text style={styles.clientName} numberOfLines={1}>
          {cd.organizationName || cd.clientName || 'Client'}
          {cd.organizationName && cd.clientName ? ` (${cd.clientName})` : ''}
        </Text>
      </View>

      <View style={styles.metaRow}>
        <Calendar size={14} color={C.textSub} />
        <Text style={styles.metaText}>
          Paid on {formatDisplayDate(item.paymentDate || item.createdAt)}
        </Text>
      </View>

      <View style={styles.amountBox}>
        <View>
          <Text style={styles.amountLabel}>Amount Received</Text>
          <Text style={styles.amountValue}>
            {formatAmount(item.paymentAmount)}
          </Text>
        </View>
        {item.invoiceNumber ? (
          <View style={styles.amountRight}>
            <Text style={styles.amountLabel}>Balance Left</Text>
            <Text
              style={[
                styles.balanceValue,
                { color: Number(item.balanceAmount || 0) > 0 ? '#D97706' : '#16A34A' },
              ]}
            >
              {formatAmount(item.balanceAmount || 0)}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={onShare}>
          <Share2 size={15} color={C.caramelText} />
          <Text style={styles.actionText}>PDF</Text>
        </TouchableOpacity>
        {onDelete ? (
          <TouchableOpacity style={styles.actionBtn} onPress={onDelete}>
            <Trash2 size={15} color={C.danger} />
            <Text style={[styles.actionText, { color: C.danger }]}>Delete</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

export function ReceiptTile({ item, onPress, onShare }) {
  const cd = item.clientDetails || {};
  return (
    <TouchableOpacity style={styles.tile} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.tileLeft}>
        <View style={styles.tileTop}>
          <Text style={styles.numText}>{item.receiptNumber}</Text>
          <Text style={styles.modeText}>{item.paymentMode}</Text>
        </View>
        <Text style={styles.tileTitle} numberOfLines={1}>
          {cd.organizationName || cd.clientName}
        </Text>
        <Text style={styles.metaText}>
          {formatDisplayDate(item.paymentDate || item.createdAt)}
        </Text>
      </View>
      <View style={styles.tileRight}>
        <Text style={styles.amountValue}>{formatAmount(item.paymentAmount)}</Text>
        <TouchableOpacity onPress={onShare} hitSlop={8}>
          <Share2 size={15} color={C.caramelText} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

export function getReceiptTableColumns({ onShare, onDelete }) {
  return [
    { key: 'receiptNumber', label: 'Receipt #', width: 100 },
    {
      key: 'client',
      label: 'Client',
      flex: 1.4,
      render: (item) =>
        item.clientDetails?.organizationName || item.clientDetails?.clientName || '—',
    },
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      width: 100,
      render: (item) => item.invoiceNumber || 'Manual',
    },
    { key: 'paymentMode', label: 'Mode', width: 130 },
    {
      key: 'paymentAmount',
      label: 'Received',
      width: 115,
      render: (item) => formatAmount(item.paymentAmount),
    },
    {
      key: 'balanceAmount',
      label: 'Balance',
      width: 110,
      render: (item) =>
        item.invoiceNumber ? formatAmount(item.balanceAmount || 0) : '—',
    },
    {
      key: 'actions',
      label: 'Actions',
      width: 100,
      renderCell: (item) => (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity onPress={() => onShare(item)}>
            <Share2 size={16} color={C.caramelText} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete(item)}>
            <Trash2 size={16} color={C.danger} />
          </TouchableOpacity>
        </View>
      ),
    },
  ];
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  numPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  numText: {
    fontSize: 12,
    fontFamily: 'Outfit-Bold',
    color: '#15803D',
  },
  refPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.slateBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  refText: {
    fontSize: 11,
    fontFamily: 'Outfit-Medium',
    color: C.textSub,
  },
  modePill: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.caramelBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  modeText: {
    fontSize: 11,
    fontFamily: 'Outfit-Bold',
    color: C.caramelText,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clientName: {
    fontSize: 15,
    fontFamily: 'Outfit-Bold',
    color: C.text,
    flex: 1,
  },
  metaText: {
    fontSize: 13,
    fontFamily: 'Outfit-Regular',
    color: C.textSub,
  },
  amountBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: C.inputBg,
    borderRadius: 10,
    padding: 10,
    marginTop: 4,
  },
  amountLabel: { fontSize: 11, fontFamily: 'Outfit-Medium', color: C.textSub },
  amountValue: {
    fontSize: 15,
    fontFamily: 'Outfit-Bold',
    color: '#15803D',
    marginTop: 2,
  },
  amountRight: { alignItems: 'flex-end' },
  balanceValue: { fontSize: 15, fontFamily: 'Outfit-Bold', marginTop: 2 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 14,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  actionText: { fontSize: 13, fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: C.border,
    gap: 12,
  },
  tileLeft: { flex: 1, gap: 4 },
  tileTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tileTitle: { fontSize: 14, fontFamily: 'Outfit-Bold', color: C.text },
  tileRight: { alignItems: 'flex-end', gap: 8 },
});
