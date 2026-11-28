import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  Building2,
  Calendar,
  Share2,
  Pencil,
  Trash2,
  Link2,
} from 'lucide-react-native';
import { C, formatAmount, formatDisplayDate } from '@/constants/appTheme';

const STATUS_BADGE = {
  Paid: { bg: '#DCFCE7', text: '#15803D', border: '#86EFAC' },
  Partial: { bg: '#FEF3C7', text: '#B45309', border: '#FCD34D' },
  Unpaid: { bg: '#FEE2E2', text: '#B91C1C', border: '#FCA5A5' },
};

export function InvoiceCard({ item, onPress, onShare, onEdit, onDelete }) {
  const cd = item.clientDetails || {};
  const badge = STATUS_BADGE[item.status] || STATUS_BADGE.Unpaid;
  const balance =
    item.balanceAmount !== undefined
      ? Number(item.balanceAmount)
      : Math.max(0, Number(item.totalAmount || 0) - Number(item.paidAmount || 0));

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.topRow}>
        <View style={styles.numPill}>
          <Text style={styles.numText}>{item.invoiceNumber || 'INV'}</Text>
        </View>
        {item.quotationNumber ? (
          <View style={styles.refPill}>
            <Link2 size={11} color={C.textSub} />
            <Text style={styles.refText}>{item.quotationNumber}</Text>
          </View>
        ) : null}
        <View style={[styles.statusPill, { backgroundColor: badge.bg, borderColor: badge.border }]}>
          <Text style={[styles.statusText, { color: badge.text }]}>
            {item.status || 'Unpaid'}
          </Text>
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {item.title}
      </Text>

      <View style={styles.metaRow}>
        <Building2 size={14} color={C.textSub} />
        <Text style={styles.metaText} numberOfLines={1}>
          {cd.organizationName || cd.clientName || 'Client'}
          {cd.organizationName && cd.clientName ? ` (${cd.clientName})` : ''}
        </Text>
      </View>

      {item.dueDate ? (
        <View style={styles.metaRow}>
          <Calendar size={14} color={C.textSub} />
          <Text style={styles.metaText}>Due: {formatDisplayDate(item.dueDate)}</Text>
        </View>
      ) : null}

      <View style={styles.amountBox}>
        <View>
          <Text style={styles.amountLabel}>Total</Text>
          <Text style={styles.amountValue}>
            {formatAmount(item.totalAmount)}
          </Text>
        </View>
        <View style={styles.amountRight}>
          <Text style={styles.amountLabel}>Balance Due</Text>
          <Text
            style={[
              styles.balanceValue,
              { color: balance > 0 ? '#DC2626' : '#16A34A' },
            ]}
          >
            {formatAmount(balance)}
          </Text>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={onShare}>
          <Share2 size={15} color={C.caramelText} />
          <Text style={styles.actionText}>PDF</Text>
        </TouchableOpacity>
        {onEdit ? (
          <TouchableOpacity style={styles.actionBtn} onPress={onEdit}>
            <Pencil size={15} color={C.text} />
            <Text style={[styles.actionText, { color: C.text }]}>Edit</Text>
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

export function InvoiceTile({ item, onPress, onShare }) {
  const cd = item.clientDetails || {};
  const badge = STATUS_BADGE[item.status] || STATUS_BADGE.Unpaid;
  return (
    <TouchableOpacity style={styles.tile} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.tileLeft}>
        <View style={styles.tileTop}>
          <Text style={styles.numText}>{item.invoiceNumber}</Text>
          <View style={[styles.statusPill, { backgroundColor: badge.bg, borderColor: badge.border }]}>
            <Text style={[styles.statusText, { color: badge.text }]}>{item.status || 'Unpaid'}</Text>
          </View>
        </View>
        <Text style={styles.tileTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.metaText} numberOfLines={1}>
          {cd.organizationName || cd.clientName}
        </Text>
      </View>
      <View style={styles.tileRight}>
        <Text style={styles.amountValue}>{formatAmount(item.totalAmount)}</Text>
        <TouchableOpacity onPress={onShare} hitSlop={8} style={styles.tileShare}>
          <Share2 size={15} color={C.caramelText} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

export function getInvoiceTableColumns({ onShare, onEdit, onDelete }) {
  return [
    {
      key: 'invoiceNumber',
      title: 'Invoice',
      width: 170,
      render: (item) => (
        <View>
          <Text style={styles.tablePrimary} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.tableSub} numberOfLines={1}>
            {item.invoiceNumber}
            {item.quotationNumber ? ` • ${item.quotationNumber}` : ''}
          </Text>
        </View>
      ),
    },
    {
      key: 'client',
      title: 'Client',
      width: 145,
      render: (item) => (
        <Text style={styles.tablePrimary} numberOfLines={1}>
          {item.clientDetails?.organizationName || item.clientDetails?.clientName || '—'}
        </Text>
      ),
    },
    {
      key: 'dueDate',
      title: 'Due Date',
      width: 105,
      render: (item) => (
        <Text style={styles.tableSub} numberOfLines={1}>
          {item.dueDate ? formatDisplayDate(item.dueDate) : '—'}
        </Text>
      ),
    },
    {
      key: 'totalAmount',
      title: 'Total',
      width: 105,
      render: (item) => (
        <Text style={styles.tablePrimary} numberOfLines={1}>
          {formatAmount(item.totalAmount)}
        </Text>
      ),
    },
    {
      key: 'balanceAmount',
      title: 'Balance',
      width: 105,
      render: (item) => {
        const bal =
          item.balanceAmount !== undefined
            ? Number(item.balanceAmount)
            : Math.max(0, Number(item.totalAmount || 0) - Number(item.paidAmount || 0));
        return (
          <Text
            style={[styles.tablePrimary, { color: bal > 0 ? '#DC2626' : '#16A34A' }]}
            numberOfLines={1}
          >
            {formatAmount(bal)}
          </Text>
        );
      },
    },
    {
      key: 'status',
      title: 'Status',
      width: 85,
      render: (item) => (
        <Text style={styles.tableSub} numberOfLines={1}>
          {item.status || 'Unpaid'}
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
          <TouchableOpacity style={styles.tableActionBtn} onPress={() => onEdit(item)}>
            <Pencil size={13} color={C.text} />
          </TouchableOpacity>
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
    backgroundColor: C.caramelBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  numText: {
    fontSize: 12,
    fontFamily: 'Outfit-Bold',
    color: C.caramelText,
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
  statusPill: {
    marginLeft: 'auto',
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'Outfit-Bold',
  },
  title: {
    fontSize: 16,
    fontFamily: 'Outfit-Bold',
    color: C.text,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    fontFamily: 'Outfit-Regular',
    color: C.textSub,
    flex: 1,
  },
  amountBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: C.inputBg,
    borderRadius: 10,
    padding: 10,
    marginTop: 4,
  },
  amountLabel: {
    fontSize: 11,
    fontFamily: 'Outfit-Medium',
    color: C.textSub,
  },
  amountValue: {
    fontSize: 15,
    fontFamily: 'Outfit-Bold',
    color: C.text,
    marginTop: 2,
  },
  amountRight: {
    alignItems: 'flex-end',
  },
  balanceValue: {
    fontSize: 15,
    fontFamily: 'Outfit-Bold',
    marginTop: 2,
  },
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
  actionText: {
    fontSize: 13,
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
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
  tileLeft: {
    flex: 1,
    gap: 4,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tileTitle: {
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
    color: C.text,
  },
  tileRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  tileShare: {
    padding: 4,
  },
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
