import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  Alert,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import { shareOrPrintPdf } from '@/utils/pdfShare';
import { X, ArrowLeft, Link2, FileEdit, IndianRupee } from 'lucide-react-native';

import { C, formatAmount, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import FormField from '@/components/ui/FormField';
import DatePickerField from '@/components/ui/DatePickerField';
import SearchablePickerModal from '@/components/ui/SearchablePickerModal';
import { toast } from '@/components/ui/ToastProvider';
import { buildReceiptHtml } from './receiptPdfTemplate';

const PAYMENT_MODES = ['Cash', 'UPI/Net Banking', 'Cheque', 'Part-Pay'];
const SECONDARY_MODES = ['UPI/Net Banking', 'Cheque'];

export default function ReceiptFormModal({
  visible = true,
  editingReceipt = null,
  onClose,
  onSaved,
  asScreen = false,
}) {
  const isEdit = Boolean(editingReceipt);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState('invoice'); // 'invoice' | 'manual'

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState('');

  const [orgName, setOrgName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');

  const [paymentDate, setPaymentDate] = useState(getTodayIso());
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [transactionId, setTransactionId] = useState('');
  const [chequeNo, setChequeNo] = useState('');

  // Part-Pay fields
  const [cashAmount, setCashAmount] = useState('');
  const [secondaryMode, setSecondaryMode] = useState('UPI/Net Banking');
  const [secondaryAmount, setSecondaryAmount] = useState('');
  const [partTransactionId, setPartTransactionId] = useState('');
  const [partChequeNo, setPartChequeNo] = useState('');

  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!visible) return;
    const loadRefs = async () => {
      try {
        const [invRes, cliRes] = await Promise.all([
          authFetch(ENDPOINTS.GET_INVOICES),
          authFetch(ENDPOINTS.GET_CLIENTS),
        ]);
        const invData = await invRes.json();
        const cliData = await cliRes.json();
        const loadedInvoices = invData.success && Array.isArray(invData.data) ? invData.data : [];
        if (loadedInvoices.length > 0) setInvoices(loadedInvoices);
        if (cliData.success && Array.isArray(cliData.data)) setClients(cliData.data);

        if (editingReceipt?.invoiceId && loadedInvoices.length > 0) {
          const matched = loadedInvoices.find((i) => i._id === String(editingReceipt.invoiceId));
          if (matched) setSelectedInvoice(matched);
        }
      } catch {
        // silent fallback
      }
    };
    loadRefs();

    if (editingReceipt) {
      const cd = editingReceipt.clientDetails || {};
      const pp = editingReceipt.partPayDetails || {};
      setMode(editingReceipt.invoiceId ? 'invoice' : 'manual');
      setSelectedInvoice(
        editingReceipt.invoiceId
          ? {
              _id: editingReceipt.invoiceId,
              invoiceNumber: editingReceipt.invoiceNumber || '',
              totalAmount: editingReceipt.invoiceTotal || 0,
              paidAmount: editingReceipt.previousPaid || 0,
              balanceAmount: editingReceipt.balanceAmount || 0,
              clientDetails: cd,
            }
          : null
      );
      setSelectedClientId(editingReceipt.clientId || '');
      setOrgName(cd.organizationName || '');
      setClientName(cd.clientName || '');
      setClientPhone(cd.clientPhone || '');
      setClientEmail(cd.clientEmail || '');
      setPaymentDate(
        editingReceipt.paymentDate
          ? new Date(editingReceipt.paymentDate).toISOString().split('T')[0]
          : getTodayIso()
      );
      setPaymentAmount(
        editingReceipt.paymentAmount !== undefined ? String(editingReceipt.paymentAmount) : ''
      );
      setPaymentMode(editingReceipt.paymentMode || 'Cash');
      setTransactionId(editingReceipt.transactionId || '');
      setChequeNo(editingReceipt.chequeNo || '');
      setCashAmount(pp.cashAmount !== undefined ? String(pp.cashAmount) : '');
      setSecondaryMode(pp.secondaryMode || 'UPI/Net Banking');
      setSecondaryAmount(pp.secondaryAmount !== undefined ? String(pp.secondaryAmount) : '');
      setPartTransactionId(pp.referenceNo || '');
      setPartChequeNo(pp.referenceNo || '');
      setNotes(editingReceipt.notes || '');
      return;
    }

    // Reset form
    setMode('invoice');
    setSelectedInvoice(null);
    setSelectedClientId('');
    setOrgName('');
    setClientName('');
    setClientPhone('');
    setClientEmail('');
    setPaymentDate(getTodayIso());
    setPaymentAmount('');
    setPaymentMode('Cash');
    setTransactionId('');
    setChequeNo('');
    setCashAmount('');
    setSecondaryMode('UPI/Net Banking');
    setSecondaryAmount('');
    setPartTransactionId('');
    setPartChequeNo('');
    setNotes('');
  }, [visible, editingReceipt]);

  const handleSelectInvoice = (inv) => {
    setSelectedInvoice(inv);
    setSelectedClientId(inv.clientId || '');
    const cd = inv.clientDetails || {};
    setOrgName(cd.organizationName || '');
    setClientName(cd.clientName || '');
    setClientPhone(cd.clientPhone || cd.phone || '');
    setClientEmail(cd.clientEmail || cd.email || '');

    const currentBal =
      inv.balanceAmount !== undefined
        ? Number(inv.balanceAmount)
        : Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0));
    setPaymentAmount(currentBal > 0 ? String(currentBal) : '');
  };

  const handleSelectClient = (client) => {
    setSelectedClientId(client._id || '');
    setOrgName(client.organizationName || '');
    setClientName(client.clientName || '');
    setClientPhone(client.clientPhone || client.phone || '');
    setClientEmail(client.clientEmail || client.email || '');
  };

  const effectiveAmount = useMemo(() => {
    if (paymentMode === 'Part-Pay') {
      const c = Number(String(cashAmount || '0').replace(/[^0-9.]/g, '')) || 0;
      const s = Number(String(secondaryAmount || '0').replace(/[^0-9.]/g, '')) || 0;
      return c + s;
    }
    return Number(String(paymentAmount || '0').replace(/[^0-9.]/g, '')) || 0;
  }, [paymentMode, paymentAmount, cashAmount, secondaryAmount]);

  const invoiceStats = useMemo(() => {
    if (mode !== 'invoice' || !selectedInvoice) return null;
    const invTotal = Number(selectedInvoice.totalAmount || 0);
    const alreadyPaid = Number(selectedInvoice.paidAmount || 0);
    const currentBalance =
      selectedInvoice.balanceAmount !== undefined
        ? Number(selectedInvoice.balanceAmount)
        : Math.max(0, invTotal - alreadyPaid);
    const remainingAfter = Math.max(0, currentBalance - effectiveAmount);
    return { invTotal, alreadyPaid, currentBalance, remainingAfter };
  }, [mode, selectedInvoice, effectiveAmount]);

  const handleSubmit = async () => {
    if (mode === 'invoice' && !selectedInvoice) {
      Alert.alert('Invoice Required', 'Please select an invoice to link this receipt.');
      return;
    }
    if (!clientName.trim() && !orgName.trim()) {
      Alert.alert('Client Required', 'Please enter or select client details.');
      return;
    }
    if (!clientPhone.trim()) {
      Alert.alert('Phone Required', 'Please enter the client phone number.');
      return;
    }
    if (effectiveAmount <= 0) {
      Alert.alert('Amount Required', 'Please enter a valid payment amount.');
      return;
    }
    if (paymentMode === 'Cheque' && !chequeNo.trim()) {
      Alert.alert('Cheque No. Required', 'Please enter the cheque number.');
      return;
    }
    if (paymentMode === 'Part-Pay' && secondaryMode === 'Cheque' && !partChequeNo.trim()) {
      Alert.alert('Cheque No. Required', 'Please enter the cheque number for Part-Pay.');
      return;
    }

    try {
      setSubmitting(true);

      let recNum = editingReceipt?.receiptNumber;
      if (!isEdit || !recNum) {
        const numRes = await authFetch(ENDPOINTS.NEXT_RECEIPT_NUMBER);
        const numData = await numRes.json();
        recNum = numData?.data?.receiptNumber || 'REC-01';
      }

      const cAmt = Number(String(cashAmount || '0').replace(/[^0-9.]/g, '')) || 0;
      const sAmt = Number(String(secondaryAmount || '0').replace(/[^0-9.]/g, '')) || 0;

      const payload = {
        receiptNumber: recNum,
        invoiceId: mode === 'invoice' && selectedInvoice ? selectedInvoice._id : null,
        invoiceNumber:
          mode === 'invoice' && selectedInvoice ? selectedInvoice.invoiceNumber : '',
        clientId: selectedClientId || null,
        clientDetails: {
          organizationName: orgName.trim() || clientName.trim(),
          clientName: clientName.trim() || orgName.trim(),
          clientPhone: clientPhone.trim(),
          clientEmail: clientEmail.trim(),
        },
        paymentDate,
        paymentAmount: effectiveAmount,
        paymentMode,
        transactionId:
          paymentMode === 'UPI/Net Banking' ? transactionId.trim() : '',
        chequeNo: paymentMode === 'Cheque' ? chequeNo.trim() : '',
        partPayDetails:
          paymentMode === 'Part-Pay'
            ? {
                cashAmount: cAmt,
                secondaryMode,
                secondaryAmount: sAmt,
                transactionId:
                  secondaryMode === 'UPI/Net Banking' ? partTransactionId.trim() : '',
                chequeNo: secondaryMode === 'Cheque' ? partChequeNo.trim() : '',
              }
            : {},
        notes: notes.trim(),
      };

      const html = buildReceiptHtml({
        ...payload,
        invoiceTotal: invoiceStats?.invTotal || 0,
        previousPaid: invoiceStats?.alreadyPaid || 0,
        balanceAmount: invoiceStats?.remainingAfter || 0,
        createdAt: new Date().toISOString(),
      });

      const printed = await Print.printToFileAsync({ html, base64: true });

      const url = isEdit
        ? ENDPOINTS.UPDATE_RECEIPT(editingReceipt._id)
        : ENDPOINTS.CREATE_RECEIPT;

      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify({ ...payload, pdfBase64: printed.base64 }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save payment receipt');
      }

      toast.success(
        isEdit ? 'Receipt Updated' : 'Receipt Created',
        `${recNum} ${isEdit ? 'updated' : 'saved'} successfully.`
      );
      onSaved?.(data.data);
      onClose();

      const safeClient = (orgName || clientName || 'client')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_');

      await shareOrPrintPdf({
        html,
        fileName: `${safeClient}_receipt`,
        base64: printed.base64,
        uri: printed.uri,
      });
    } catch (err) {
      Alert.alert('Save Failed', err.message || 'Could not save payment receipt.');
    } finally {
      setSubmitting(false);
    }
  };

  const content = (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        {asScreen ? (
          <TouchableOpacity onPress={onClose} hitSlop={10} style={styles.closeBtn}>
            <ArrowLeft size={20} color={C.text} />
          </TouchableOpacity>
        ) : null}
        <Text style={[styles.headerTitle, asScreen && { flex: 1, marginLeft: 10 }]}>
          {isEdit ? `Edit ${editingReceipt.receiptNumber}` : 'New Payment Receipt'}
        </Text>
        {!asScreen ? (
          <TouchableOpacity onPress={onClose} hitSlop={10} style={styles.closeBtn}>
            <X size={20} color={C.text} />
          </TouchableOpacity>
        ) : null}
      </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
          >
            {/* Mode Switch */}
            <View style={styles.modeSwitch}>
              <TouchableOpacity
                style={[styles.modeBtn, mode === 'invoice' && styles.modeBtnActive]}
                onPress={() => setMode('invoice')}
                activeOpacity={0.8}
              >
                <Link2
                  size={15}
                  color={mode === 'invoice' ? '#FFFFFF' : C.textSub}
                />
                <Text
                  style={[
                    styles.modeBtnText,
                    mode === 'invoice' && styles.modeBtnTextActive,
                  ]}
                >
                  Link to Invoice
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeBtn, mode === 'manual' && styles.modeBtnActive]}
                onPress={() => {
                  setMode('manual');
                  setSelectedInvoice(null);
                }}
                activeOpacity={0.8}
              >
                <FileEdit
                  size={15}
                  color={mode === 'manual' ? '#FFFFFF' : C.textSub}
                />
                <Text
                  style={[
                    styles.modeBtnText,
                    mode === 'manual' && styles.modeBtnTextActive,
                  ]}
                >
                  Manual Receipt
                </Text>
              </TouchableOpacity>
            </View>

            {mode === 'invoice' ? (
              <>
                <SearchablePickerModal
                  label="Select Existing Invoice"
                  placeholder="Search by client, organization, or invoice title..."
                  searchPlaceholder="Search client name, org name, or invoice title..."
                  items={invoices}
                  selectedId={selectedInvoice?._id || ''}
                  onSelect={handleSelectInvoice}
                  getId={(inv) => inv._id}
                  getBadge={(inv) => inv.invoiceNumber || 'INV'}
                  getLabel={(inv) => inv.title || 'Untitled Invoice'}
                  getSubLabel={(inv) => {
                    const cd = inv.clientDetails || {};
                    const who = [cd.organizationName, cd.clientName]
                      .filter(Boolean)
                      .join(' • ');
                    const bal =
                      inv.balanceAmount !== undefined
                        ? inv.balanceAmount
                        : Math.max(0, (inv.totalAmount || 0) - (inv.paidAmount || 0));
                    return `${who} — Bal: ${formatAmount(bal)}`;
                  }}
                  filterFn={(inv, query) => {
                    const cd = inv.clientDetails || {};
                    return (
                      (inv.title || '').toLowerCase().includes(query) ||
                      (inv.invoiceNumber || '').toLowerCase().includes(query) ||
                      (cd.clientName || '').toLowerCase().includes(query) ||
                      (cd.organizationName || '').toLowerCase().includes(query)
                    );
                  }}
                  emptyText="No matching invoices found"
                />

                {invoiceStats ? (
                  <View style={styles.balanceCard}>
                    <Text style={styles.balanceCardTitle}>
                      Invoice Balance Overview ({selectedInvoice?.invoiceNumber})
                    </Text>
                    <View style={styles.balRow}>
                      <Text style={styles.balLabel}>Invoice Total</Text>
                      <Text style={styles.balVal}>
                        {formatAmount(invoiceStats.invTotal)}
                      </Text>
                    </View>
                    <View style={styles.balRow}>
                      <Text style={styles.balLabel}>Already Paid</Text>
                      <Text style={[styles.balVal, { color: '#16A34A' }]}>
                        {formatAmount(invoiceStats.alreadyPaid)}
                      </Text>
                    </View>
                    <View style={styles.balRow}>
                      <Text style={styles.balLabel}>Current Balance Payment</Text>
                      <Text style={[styles.balVal, { color: '#DC2626' }]}>
                        {formatAmount(invoiceStats.currentBalance)}
                      </Text>
                    </View>
                    <View style={[styles.balRow, styles.balRowBorder]}>
                      <Text style={styles.balAfterLabel}>
                        Balance After This Receipt
                      </Text>
                      <Text style={styles.balAfterVal}>
                        {formatAmount(invoiceStats.remainingAfter)}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </>
            ) : (
              <SearchablePickerModal
                label="Quick Fill from Saved Clients (Optional)"
                placeholder="Search saved clients or fill manually below..."
                searchPlaceholder="Search client name or organization..."
                items={clients}
                selectedId={selectedClientId}
                onSelect={handleSelectClient}
                getId={(c) => c._id}
                getLabel={(c) => c.organizationName || c.clientName}
                getSubLabel={(c) =>
                  [c.clientName, c.clientPhone || c.phone].filter(Boolean).join(' • ')
                }
                filterFn={(c, query) =>
                  (c.clientName || '').toLowerCase().includes(query) ||
                  (c.organizationName || '').toLowerCase().includes(query) ||
                  (c.clientPhone || c.phone || '').includes(query)
                }
              />
            )}

            <Text style={styles.sectionTitle}>Client Details</Text>
            <FormField
              label="Organization / Business Name"
              value={orgName}
              onChangeText={setOrgName}
              placeholder="e.g. Acme Pvt Ltd"
            />
            <FormField
              label="Client Contact Name"
              value={clientName}
              onChangeText={setClientName}
              placeholder="e.g. Rahul Sharma"
              required
            />
            <FormField
              label="Phone Number"
              value={clientPhone}
              onChangeText={setClientPhone}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
            />
            <FormField
              label="Email Address"
              value={clientEmail}
              onChangeText={setClientEmail}
              placeholder="client@company.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <Text style={styles.sectionTitle}>Payment Details</Text>
            <DatePickerField
              label="Payment Date"
              value={paymentDate}
              onChange={setPaymentDate}
              required
            />

            <Text style={styles.fieldLabel}>Mode of Payment *</Text>
            <View style={styles.chipWrap}>
              {PAYMENT_MODES.map((m) => {
                const active = paymentMode === m;
                return (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setPaymentMode(m)}
                  >
                    <Text
                      style={[styles.chipText, active && styles.chipTextActive]}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {paymentMode !== 'Part-Pay' ? (
              <>
                <FormField
                  label="Payment Amount (₹)"
                  value={paymentAmount}
                  onChangeText={setPaymentAmount}
                  placeholder="15000"
                  keyboardType="numeric"
                  required
                />

                {paymentMode === 'UPI/Net Banking' ? (
                  <FormField
                    label="Transaction ID (Optional)"
                    value={transactionId}
                    onChangeText={setTransactionId}
                    placeholder="e.g. UTR / UPI Reference ID"
                  />
                ) : null}

                {paymentMode === 'Cheque' ? (
                  <FormField
                    label="Cheque Number"
                    value={chequeNo}
                    onChangeText={setChequeNo}
                    placeholder="e.g. 004512"
                    required
                  />
                ) : null}
              </>
            ) : (
              <View style={styles.partPayCard}>
                <Text style={styles.partPayTitle}>Part-Pay Split Breakdown</Text>
                <FormField
                  label="Cash Amount (₹)"
                  value={cashAmount}
                  onChangeText={setCashAmount}
                  placeholder="5000"
                  keyboardType="numeric"
                  required
                />

                <Text style={styles.fieldLabel}>Second Payment Mode</Text>
                <View style={styles.chipWrap}>
                  {SECONDARY_MODES.map((sm) => {
                    const active = secondaryMode === sm;
                    return (
                      <TouchableOpacity
                        key={sm}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setSecondaryMode(sm)}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {sm}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <FormField
                  label={`${secondaryMode} Amount (₹)`}
                  value={secondaryAmount}
                  onChangeText={setSecondaryAmount}
                  placeholder="10000"
                  keyboardType="numeric"
                  required
                />

                {secondaryMode === 'UPI/Net Banking' ? (
                  <FormField
                    label="Transaction ID (Optional)"
                    value={partTransactionId}
                    onChangeText={setPartTransactionId}
                    placeholder="e.g. UTR / UPI Reference ID"
                  />
                ) : (
                  <FormField
                    label="Cheque Number"
                    value={partChequeNo}
                    onChangeText={setPartChequeNo}
                    placeholder="e.g. 004512"
                    required
                  />
                )}
              </View>
            )}

            <View style={styles.totalBar}>
              <View style={styles.totalLeft}>
                <IndianRupee size={16} color="#15803D" />
                <Text style={styles.totalLabel}>Total Receipt Amount</Text>
              </View>
              <Text style={styles.totalValue}>{formatAmount(effectiveAmount)}</Text>
            </View>

            <FormField
              label="Notes (Optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Any payment remarks..."
              multiline
            />
          </ScrollView>
        </KeyboardAvoidingView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>Save &amp; Export PDF</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
  );

  if (asScreen) return content;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}
    >
      {content}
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
  headerTitle: { fontSize: 18, fontFamily: 'Outfit-Bold', color: C.text },
  closeBtn: { padding: 4 },
  body: { padding: 16, paddingBottom: 32 },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: C.slateBg,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  modeBtnActive: { backgroundColor: C.caramelDark },
  modeBtnText: {
    fontSize: 13,
    fontFamily: 'Outfit-SemiBold',
    color: C.textSub,
  },
  modeBtnTextActive: { color: '#FFFFFF' },
  balanceCard: {
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    gap: 6,
  },
  balanceCardTitle: {
    fontSize: 12.5,
    fontFamily: 'Outfit-Bold',
    color: '#0284C7',
    marginBottom: 4,
  },
  balRow: { flexDirection: 'row', justifyContent: 'space-between' },
  balRowBorder: {
    borderTopWidth: 1,
    borderTopColor: '#BAE6FD',
    paddingTop: 6,
    marginTop: 4,
  },
  balLabel: { fontSize: 12.5, fontFamily: 'Outfit-Medium', color: C.textSub },
  balVal: { fontSize: 13, fontFamily: 'Outfit-Bold', color: C.text },
  balAfterLabel: { fontSize: 13, fontFamily: 'Outfit-Bold', color: C.text },
  balAfterVal: { fontSize: 14, fontFamily: 'Outfit-Bold', color: C.caramelText },
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
    color: C.text,
    marginTop: 6,
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: C.text,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  chipActive: {
    backgroundColor: C.caramelDark,
    borderColor: C.caramelDark,
  },
  chipText: { fontSize: 13, fontFamily: 'Outfit-Medium', color: C.textSub },
  chipTextActive: { color: '#FFFFFF', fontFamily: 'Outfit-Bold' },
  partPayCard: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  partPayTitle: {
    fontSize: 13,
    fontFamily: 'Outfit-Bold',
    color: C.caramelText,
    marginBottom: 10,
  },
  totalBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#DCFCE7',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  totalLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  totalLabel: { fontSize: 14, fontFamily: 'Outfit-SemiBold', color: '#15803D' },
  totalValue: { fontSize: 17, fontFamily: 'Outfit-Bold', color: '#15803D' },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  cancelBtn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: C.slateBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontSize: 14, fontFamily: 'Outfit-SemiBold', color: C.textSub },
  submitBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: C.caramelDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { fontSize: 14, fontFamily: 'Outfit-Bold', color: '#FFFFFF' },
});
