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
import { X, Share2, Trash2, Link2, Calendar } from 'lucide-react-native';
import { C, formatAmount, formatDisplayDate } from '@/constants/appTheme';

export default function ReceiptDetailModal({
  receipt,
  onClose,
  onShare,
  onDelete,
}) {
  if (!receipt) return null;

  const cd = receipt.clientDetails || {};
  const phone = cd.clientPhone || cd.phone || '';
  const email = cd.clientEmail || cd.email || '';
  const pp = receipt.partPayDetails || {};

  return (
    <Modal
      visible={Boolean(receipt)}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.headerSub}>{receipt.receiptNumber || 'RECEIPT'}</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {cd.organizationName || cd.clientName || 'Payment Receipt'}
            </Text>
          </View>
          <TouchableOpacity onPress={onClose} hitSlop={10} style={styles.closeBtn}>
            <X size={20} color={C.text} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Received From</Text>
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
                  {formatDisplayDate(receipt.paymentDate || receipt.createdAt)}
                </Text>
              </View>
              {receipt.invoiceNumber ? (
                <View style={styles.metaItem}>
                  <Link2 size={14} color={C.caramelText} />
                  <Text style={[styles.metaText, { color: C.caramelText }]}>
                    Invoice: {receipt.invoiceNumber}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Payment Breakdown</Text>
            <View style={styles.line}>
              <Text style={styles.lineLabel}>Mode of Payment</Text>
              <Text style={styles.lineVal}>{receipt.paymentMode}</Text>
            </View>

            {receipt.paymentMode === 'UPI/Net Banking' && receipt.transactionId ? (
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Transaction ID</Text>
                <Text style={styles.lineVal}>{receipt.transactionId}</Text>
              </View>
            ) : null}

            {receipt.paymentMode === 'Cheque' && receipt.chequeNo ? (
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Cheque No.</Text>
                <Text style={styles.lineVal}>{receipt.chequeNo}</Text>
              </View>
            ) : null}

            {receipt.paymentMode === 'Part-Pay' ? (
              <>
                <View style={styles.line}>
                  <Text style={styles.lineLabel}>Cash Amount</Text>
                  <Text style={styles.lineVal}>{formatAmount(pp.cashAmount || 0)}</Text>
                </View>
                <View style={styles.line}>
                  <Text style={styles.lineLabel}>
                    {pp.secondaryMode || 'UPI/Net Banking'} Amount
                  </Text>
                  <Text style={styles.lineVal}>
                    {formatAmount(pp.secondaryAmount || 0)}
                  </Text>
                </View>
                {pp.transactionId ? (
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Transaction ID</Text>
                    <Text style={styles.lineVal}>{pp.transactionId}</Text>
                  </View>
                ) : null}
                {pp.chequeNo ? (
                  <View style={styles.line}>
                    <Text style={styles.lineLabel}>Cheque No.</Text>
                    <Text style={styles.lineVal}>{pp.chequeNo}</Text>
                  </View>
                ) : null}
              </>
            ) : null}

            <View style={[styles.line, styles.highlightLine]}>
              <Text style={styles.paidLabel}>Total Received</Text>
              <Text style={styles.paidVal}>{formatAmount(receipt.paymentAmount)}</Text>
            </View>
          </View>

          {receipt.invoiceNumber ? (
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>Invoice Balance Status</Text>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Invoice Total</Text>
                <Text style={styles.lineVal}>{formatAmount(receipt.invoiceTotal || 0)}</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Previously Paid</Text>
                <Text style={styles.lineVal}>{formatAmount(receipt.previousPaid || 0)}</Text>
              </View>
              <View style={styles.line}>
                <Text style={styles.lineLabel}>Balance Remaining</Text>
                <Text
                  style={[
                    styles.lineVal,
                    {
                      color:
                        Number(receipt.balanceAmount || 0) > 0 ? '#D97706' : '#16A34A',
                    },
                  ]}
                >
                  {formatAmount(receipt.balanceAmount || 0)}
                </Text>
              </View>
            </View>
          ) : null}

          {receipt.notes ? (
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>Notes</Text>
              <Text style={styles.notesText}>{receipt.notes}</Text>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.footerBtn, styles.primaryBtn]}
            onPress={() => onShare?.(receipt)}
          >
            <Share2 size={16} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Export / Share PDF</Text>
          </TouchableOpacity>
          {onDelete ? (
            <TouchableOpacity
              style={[styles.footerBtn, styles.dangerBtn]}
              onPress={() => {
                onClose();
                onDelete(receipt);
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
  headerSub: { fontSize: 12, fontFamily: 'Outfit-Bold', color: '#15803D' },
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
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: 'Outfit-Bold',
    color: C.caramelText,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  clientName: { fontSize: 16, fontFamily: 'Outfit-Bold', color: C.text },
  clientSub: { fontSize: 13, fontFamily: 'Outfit-Regular', color: C.textSub },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 4 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 13, fontFamily: 'Outfit-Medium', color: C.textSub },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  lineLabel: { fontSize: 13, fontFamily: 'Outfit-Medium', color: C.textSub },
  lineVal: { fontSize: 13.5, fontFamily: 'Outfit-Bold', color: C.text },
  highlightLine: {
    borderTopWidth: 1,
    borderTopColor: C.border,
    marginTop: 4,
    paddingTop: 10,
  },
  paidLabel: { fontSize: 14, fontFamily: 'Outfit-Bold', color: '#15803D' },
  paidVal: { fontSize: 16, fontFamily: 'Outfit-Bold', color: '#15803D' },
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
  dangerBtn: { backgroundColor: C.dangerBg },
});
