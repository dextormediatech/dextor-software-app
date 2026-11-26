import React from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Share2, Pencil, Trash2, Link2, Calendar } from 'lucide-react-native';
import { C, formatAmount, formatDisplayDate } from '@/constants/appTheme';

export default function InvoiceDetailModal({
  invoice,
  onClose,
  onShare,
  onEdit,
  onDelete,
}) {
  if (!invoice) return null;

  const cd = invoice.clientDetails || {};
  const phone = cd.clientPhone || cd.phone || '';
  const email = cd.clientEmail || cd.email || '';
  const balance =
    invoice.balanceAmount !== undefined
      ? Number(invoice.balanceAmount)
      : Math.max(0, Number(invoice.totalAmount || 0) - Number(invoice.paidAmount || 0));

  return (
    <Modal
      visible={Boolean(invoice)}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.headerSub}>{invoice.invoiceNumber || 'INVOICE'}</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {invoice.title}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} hitSlop={10} style={styles.closeBtn}>
            <X size={20} color={C.text} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Client Details</Text>
            <Text style={styles.clientName}>
              {cd.organizationName || cd.clientName || 'Client'}
            </Text>
            {cd.clientName && cd.organizationName ? (
              <Text style={styles.clientSub}>{cd.clientName}</Text>
            ) : null}
            {phone ? <Text style={styles.clientSub}>{phone}</Text> : null}
            {email ? <Text style={styles.clientSub}>{email}</Text> : null}

            <View style={styles.metaRow}>
              <View style={styles.metaItem}>
                <Calendar size={14} color={C.textSub} />
                <Text style={styles.metaText}>
                  Due: {invoice.dueDate ? formatDisplayDate(invoice.dueDate) : '—'}
                </Text>
              </View>
              {invoice.quotationNumber ? (
                <View style={styles.metaItem}>
                  <Link2 size={14} color={C.caramelText} />
                  <Text style={[styles.metaText, { color: C.caramelText }]}>
                    Linked: {invoice.quotationNumber}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Invoice Items</Text>
            {(invoice.items || []).map((it, idx) => (
              <View key={idx} style={styles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{it.title || `Item ${idx + 1}`}</Text>
                  {it.description ? (
                    <Text style={styles.itemDesc}>{it.description}</Text>
                  ) : null}
                </View>
                <Text style={styles.itemAmt}>{formatAmount(it.amount)}</Text>
              </View>
            ))}

            <View style={styles.totalsWrap}>
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalVal}>{formatAmount(invoice.totalAmount)}</Text>
              </View>
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Paid Amount</Text>
                <Text style={[styles.totalVal, { color: '#16A34A' }]}>
                  {formatAmount(invoice.paidAmount || 0)}
                </Text>
              </View>
              <View style={styles.totalLine}>
                <Text style={styles.balanceLabel}>Balance Due</Text>
                <Text
                  style={[
                    styles.balanceVal,
                    { color: balance > 0 ? '#DC2626' : '#16A34A' },
                  ]}
                >
                  {formatAmount(balance)}
                </Text>
              </View>
            </View>
          </View>

          {invoice.notes ? (
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>Notes</Text>
              <Text style={styles.notesText}>{invoice.notes}</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.footerBtn, styles.primaryBtn]}
            onPress={() => onShare?.(invoice)}
          >
            <Share2 size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Export / Share PDF</Text>
          </TouchableOpacity>
          {onEdit ? (
            <TouchableOpacity
              style={[styles.footerBtn, styles.secondaryBtn]}
              onPress={() => {
                onClose();
                onEdit(invoice);
              }}
            >
              <Pencil size={16} color={C.text} />
            </TouchableOpacity>
          ) : null}
          {onDelete ? (
            <TouchableOpacity
              style={[styles.footerBtn, styles.dangerBtn]}
              onPress={() => {
                onClose();
                onDelete(invoice);
              }}
            >
              <Trash2 size={16} color={C.danger} />
            </TouchableOpacity>
          ) : null}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: 'Outfit-Bold',
    color: C.caramelText,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Outfit-Bold',
    color: C.text,
    marginTop: 2,
  },
  closeBtn: { padding: 6 },
  body: { padding: 16, gap: 14, paddingBottom: 28 },
  card: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: 'Outfit-Bold',
    color: C.caramelText,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  clientName: { fontSize: 16, fontFamily: 'Outfit-Bold', color: C.text },
  clientSub: { fontSize: 13, fontFamily: 'Outfit-Regular', color: C.textSub },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 13, fontFamily: 'Outfit-Medium', color: C.textSub },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    gap: 12,
  },
  itemTitle: { fontSize: 14, fontFamily: 'Outfit-SemiBold', color: C.text },
  itemDesc: { fontSize: 12, fontFamily: 'Outfit-Regular', color: C.textSub, marginTop: 2 },
  itemAmt: { fontSize: 14, fontFamily: 'Outfit-Bold', color: C.text },
  totalsWrap: { marginTop: 8, gap: 6 },
  totalLine: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 13, fontFamily: 'Outfit-Medium', color: C.textSub },
  totalVal: { fontSize: 14, fontFamily: 'Outfit-Bold', color: C.text },
  balanceLabel: { fontSize: 14, fontFamily: 'Outfit-Bold', color: C.text },
  balanceVal: { fontSize: 16, fontFamily: 'Outfit-Bold' },
  notesText: { fontSize: 13, fontFamily: 'Outfit-Regular', color: C.textSub, lineHeight: 20 },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  primaryBtn: { flex: 1, backgroundColor: C.caramelDark },
  primaryBtnText: { fontSize: 14, fontFamily: 'Outfit-Bold', color: '#FFFFFF' },
  secondaryBtn: { backgroundColor: C.slateBg },
  dangerBtn: { backgroundColor: C.dangerBg },
});
