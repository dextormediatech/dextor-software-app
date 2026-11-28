import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  Building2,
  Calendar,
  Share2,
  Pencil,
  Trash2,
  Link2,
  CreditCard,
} from 'lucide-react-native';
import { C, formatAmount, formatDisplayDate } from '@/constants/appTheme';

export function ReceiptCard({ item, onPress, onShare, onEdit, onDelete }) {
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
        {onEdit ? (
          <TouchableOpacity style={styles.actionBtn} onPress={onEdit}>
            <Pencil size={15} color={C.text} />
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>
        ) : null}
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

export function ReceiptTile({ item, onPress, onShare, onEdit }) {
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
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {onEdit ? (
            <TouchableOpacity onPress={onEdit} hitSlop={8}>
              <Pencil size={15} color={C.textSub} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={onShare} hitSlop={8}>
            <Share2 size={15} color={C.caramelText} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function getReceiptTableColumns({ onShare, onEdit, onDelete }) {
  return [
    {
      key: 'receiptNumber',
      title: 'Receipt',
      width: 130,
      render: (item) => (
        <View>
          <Text style={styles.tablePrimary} numberOfLines={1}>
            {item.receiptNumber || 'REC'}
          </Text>
          <Text style={styles.tableSub} numberOfLines={1}>
            {item.invoiceNumber ? `Inv: ${item.invoiceNumber}` : 'Manual'}
          </Text>
        </View>
      ),
    },
    {
      key: 'client',
      title: 'Client',
      width: 150,
      render: (item) => (
        <Text style={styles.tablePrimary} numberOfLines={1}>
          {item.clientDetails?.organizationName || item.clientDetails?.clientName || '—'}
        </Text>
      ),
    },
    {
      key: 'paymentMode',
      title: 'Mode',
      width: 120,
      render: (item) => (
        <Text style={styles.tableSub} numberOfLines={1}>
          {item.paymentMode || 'Cash'}
        </Text>
      ),
    },
    {
      key: 'paymentAmount',
      title: 'Received',
      width: 110,
      render: (item) => (
        <Text style={[styles.tablePrimary, { color: '#15803D' }]} numberOfLines={1}>
          {formatAmount(item.paymentAmount)}
        </Text>
      ),
    },
    {
      key: 'balanceAmount',
      title: 'Balance',
      width: 105,
      render: (item) => (
        <Text style={styles.tableSub} numberOfLines={1}>
          {item.invoiceNumber ? formatAmount(item.balanceAmount || 0) : '—'}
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
          <TouchableOpacity style={styles.tableActionBtn} onPress={() => onShare(item)}>
            <Share2 size={13} color={C.caramelText} />
          </TouchableOpacity>
          {onEdit ? (
            <TouchableOpacity style={styles.tableActionBtn} onPress={() => onEdit(item)}>
              <Pencil size={13} color={C.text} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[styles.tableActionBtn, { backgroundColor: C.dangerBg }]}
            onPress={() => onDelete(item)}
          >
            <Trash2 size={13} color={C.danger} />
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
  tablePrimary: {
    fontSize: 13,
    fontFamily: 'Outfit-SemiBold',
    color: C.text,
  },
  tableSub: {
    fontSize: 11.5,
    fontFamily: 'Outfit-Regular',
    color: C.textSub,
    marginTop: 1,
  },
  tableActionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
