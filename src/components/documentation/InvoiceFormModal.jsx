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
import {
  X,
  ArrowLeft,
  Plus,
  Trash2,
  Link2,
  FileEdit,
  IndianRupee,
} from 'lucide-react-native';

import { C, formatAmount, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import FormField from '@/components/ui/FormField';
import DatePickerField from '@/components/ui/DatePickerField';
import SearchablePickerModal from '@/components/ui/SearchablePickerModal';
import { toast } from '@/components/ui/ToastProvider';
import { buildInvoiceHtml } from './invoicePdfTemplate';

const DEFAULT_INVOICE_NOTES =
  '1. Kindly make advance payment on or before due date.\n2. Share payment screenshot on successful payment.';

const EMPTY_ITEM = () => ({ title: '', description: '', amount: '' });

export default function InvoiceFormModal({
  visible = true,
  editingInvoice,
  onClose,
  onSaved,
  asScreen = false,
}) {
  const isEdit = Boolean(editingInvoice);
  const [submitting, setSubmitting] = useState(false);

  const [mode, setMode] = useState('quotation'); // 'quotation' | 'manual'
  const [quotations, setQuotations] = useState([]);
  const [clients, setClients] = useState([]);

  const [selectedQuotationId, setSelectedQuotationId] = useState('');
  const [quotationNumber, setQuotationNumber] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');

  const [orgName, setOrgName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');

  const [title, setTitle] = useState('');
  const [items, setItems] = useState([EMPTY_ITEM()]);
  const [dueDate, setDueDate] = useState(getTodayIso());
  const [notes, setNotes] = useState(DEFAULT_INVOICE_NOTES);

  useEffect(() => {
    if (!visible) return;
    const loadRefs = async () => {
      try {
        const [qRes, cRes] = await Promise.all([
          authFetch(ENDPOINTS.GET_QUOTATIONS),
          authFetch(ENDPOINTS.GET_CLIENTS),
        ]);
        const qData = await qRes.json();
        const cData = await cRes.json();
        if (qData.success && Array.isArray(qData.data)) setQuotations(qData.data);
        if (cData.success && Array.isArray(cData.data)) setClients(cData.data);
      } catch {
        // silent fallback
      }
    };
    loadRefs();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    if (editingInvoice) {
      setMode(editingInvoice.quotationId ? 'quotation' : 'manual');
      setSelectedQuotationId(editingInvoice.quotationId || '');
      setQuotationNumber(editingInvoice.quotationNumber || '');
      setSelectedClientId(editingInvoice.clientId || '');
      const cd = editingInvoice.clientDetails || {};
      setOrgName(cd.organizationName || '');
      setClientName(cd.clientName || '');
      setClientPhone(cd.clientPhone || cd.phone || '');
      setClientEmail(cd.clientEmail || cd.email || '');
      setTitle(editingInvoice.title || '');
      setItems(
        Array.isArray(editingInvoice.items) && editingInvoice.items.length > 0
          ? editingInvoice.items.map((it) => ({
              title: it.title || '',
              description: it.description || '',
              amount: String(it.amount ?? ''),
            }))
          : [EMPTY_ITEM()]
      );
      setDueDate(
        editingInvoice.dueDate
          ? new Date(editingInvoice.dueDate).toISOString().split('T')[0]
          : getTodayIso()
      );
      setNotes(editingInvoice.notes || DEFAULT_INVOICE_NOTES);
    } else {
      setMode('quotation');
      setSelectedQuotationId('');
      setQuotationNumber('');
      setSelectedClientId('');
      setOrgName('');
      setClientName('');
      setClientPhone('');
      setClientEmail('');
      setTitle('');
      setItems([EMPTY_ITEM()]);
      setDueDate(getTodayIso());
      setNotes(DEFAULT_INVOICE_NOTES);
    }
  }, [visible, editingInvoice]);

  const handleSelectQuotation = (q) => {
    setSelectedQuotationId(q._id || '');
    setQuotationNumber(q.quotationNumber || '');
    setSelectedClientId(q.clientId || '');
    const cd = q.clientDetails || {};
    setOrgName(cd.organizationName || '');
    setClientName(cd.clientName || '');
    setClientPhone(cd.clientPhone || cd.phone || '');
    setClientEmail(cd.clientEmail || cd.email || '');
    setTitle(q.title || '');

    const qItems = Array.isArray(q.items) ? q.items : [];
    const oneTimeItems = qItems.filter(
      (it) => !it.billing || it.billing === 'One-Time'
    );
    const sourceItems = oneTimeItems.length > 0 ? oneTimeItems : qItems;
    if (sourceItems.length > 0) {
      setItems(
        sourceItems.map((it) => ({
          title: it.title || '',
          description: it.description || '',
          amount: String(it.amount ?? '').replace(/[^0-9.]/g, '') || '0',
        }))
      );
    } else {
      setItems([
        {
          title: q.title || 'Project Quotation',
          description: '',
          amount: String(q.totalAmount || 0),
        },
      ]);
    }
  };

  const handleSelectClient = (client) => {
    setSelectedClientId(client._id || '');
    setOrgName(client.organizationName || '');
    setClientName(client.clientName || '');
    setClientPhone(client.clientPhone || client.phone || '');
    setClientEmail(client.clientEmail || client.email || '');
  };

  const totalAmount = useMemo(
    () =>
      items.reduce((sum, it) => {
        const n = Number(String(it.amount || '').replace(/[^0-9.]/g, ''));
        return sum + (Number.isFinite(n) ? n : 0);
      }, 0),
    [items]
  );

  const updateItem = (idx, key, val) => {
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, [key]: val } : it))
    );
  };

  const addItem = () => setItems((prev) => [...prev, EMPTY_ITEM()]);
  const removeItem = (idx) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!clientName.trim() && !orgName.trim()) {
      Alert.alert('Client Required', 'Please enter or select client details.');
      return;
    }
    if (!clientPhone.trim()) {
      Alert.alert('Phone Required', 'Please enter the client phone number.');
      return;
    }
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter an invoice title.');
      return;
    }
    if (!dueDate) {
      Alert.alert('Due Date Required', 'Please select an invoice due date.');
      return;
    }

    const cleanItems = items
      .filter((it) => it.title.trim() || it.description.trim() || it.amount)
      .map((it) => ({
        title: it.title.trim() || title.trim(),
        description: it.description.trim(),
        amount: Number(String(it.amount || '0').replace(/[^0-9.]/g, '')) || 0,
      }));

    if (cleanItems.length === 0 || totalAmount <= 0) {
      Alert.alert('Amount Required', 'Please add at least one item with a valid amount.');
      return;
    }

    try {
      setSubmitting(true);

      let invNum = editingInvoice?.invoiceNumber;
      if (!invNum) {
        const numRes = await authFetch(ENDPOINTS.NEXT_INVOICE_NUMBER);
        const numData = await numRes.json();
        invNum = numData?.data?.invoiceNumber || 'INV-01';
      }

      const payload = {
        invoiceNumber: invNum,
        quotationId: mode === 'quotation' && selectedQuotationId ? selectedQuotationId : null,
        quotationNumber: mode === 'quotation' ? quotationNumber : '',
        clientId: selectedClientId || null,
        clientDetails: {
          organizationName: orgName.trim() || clientName.trim(),
          clientName: clientName.trim() || orgName.trim(),
          clientPhone: clientPhone.trim(),
          clientEmail: clientEmail.trim(),
        },
        title: title.trim(),
        items: cleanItems,
        totalAmount,
        dueDate,
        notes: notes.trim(),
      };

      const html = buildInvoiceHtml({
        ...payload,
        paidAmount: editingInvoice?.paidAmount || 0,
        balanceAmount: Math.max(0, totalAmount - Number(editingInvoice?.paidAmount || 0)),
        status: editingInvoice?.status || 'Unpaid',
        createdAt: editingInvoice?.createdAt || new Date().toISOString(),
      });

      const printed = await Print.printToFileAsync({ html, base64: true });

      const url = isEdit
        ? ENDPOINTS.UPDATE_INVOICE(editingInvoice._id)
        : ENDPOINTS.CREATE_INVOICE;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await authFetch(url, {
        method,
        body: JSON.stringify({ ...payload, pdfBase64: printed.base64 }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save invoice');
      }

      toast.success(
        isEdit ? 'Invoice Updated' : 'Invoice Created',
        `${invNum} saved successfully.`
      );
      onSaved?.(data.data);
      onClose();

      const safeClient = (orgName || clientName || 'client')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_');

      await shareOrPrintPdf({
        html,
        fileName: `${safeClient}_invoice`,
        base64: printed.base64,
        uri: printed.uri,
      });
    } catch (err) {
      Alert.alert('Save Failed', err.message || 'Could not save invoice.');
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
          {isEdit ? `Edit ${editingInvoice?.invoiceNumber}` : 'Create Invoice'}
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
                style={[styles.modeBtn, mode === 'quotation' && styles.modeBtnActive]}
                onPress={() => setMode('quotation')}
                activeOpacity={0.8}
              >
                <Link2
                  size={15}
                  color={mode === 'quotation' ? '#FFFFFF' : C.textSub}
                />
                <Text
                  style={[
                    styles.modeBtnText,
                    mode === 'quotation' && styles.modeBtnTextActive,
                  ]}
                >
                  Link to Quotation
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modeBtn, mode === 'manual' && styles.modeBtnActive]}
                onPress={() => setMode('manual')}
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
                  Manual Invoice
                </Text>
              </TouchableOpacity>
            </View>

            {mode === 'quotation' ? (
              <SearchablePickerModal
                label="Select Existing Quotation"
                placeholder="Search by client, organization, or quotation title..."
                searchPlaceholder="Search client name, org name, or quotation title..."
                items={quotations}
                selectedId={selectedQuotationId}
                onSelect={handleSelectQuotation}
                getId={(q) => q._id}
                getBadge={(q) => q.quotationNumber || 'QUOT'}
                getLabel={(q) => q.title || 'Untitled Quotation'}
                getSubLabel={(q) => {
                  const cd = q.clientDetails || {};
                  const who = [cd.organizationName, cd.clientName]
                    .filter(Boolean)
                    .join(' • ');
                  return `${who} — ${formatAmount(q.totalAmount || 0)}`;
                }}
                filterFn={(q, query) => {
                  const cd = q.clientDetails || {};
                  return (
                    (q.title || '').toLowerCase().includes(query) ||
                    (q.quotationNumber || '').toLowerCase().includes(query) ||
                    (cd.clientName || '').toLowerCase().includes(query) ||
                    (cd.organizationName || '').toLowerCase().includes(query)
                  );
                }}
                emptyText="No matching quotations found"
              />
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

            {/* Client Details */}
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

            {/* Invoice Info */}
            <Text style={styles.sectionTitle}>Invoice Details</Text>
            <FormField
              label="Invoice Title"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Website Development Advance Invoice"
              required
            />

            <DatePickerField
              label="Invoice Due Date"
              value={dueDate}
              onChange={setDueDate}
              required
            />

            {/* Items */}
            <View style={styles.itemsHeader}>
              <Text style={styles.sectionTitle}>Scope &amp; Amount</Text>
              <TouchableOpacity style={styles.addBtn} onPress={addItem}>
                <Plus size={15} color={C.caramelText} />
                <Text style={styles.addBtnText}>Add Item</Text>
              </TouchableOpacity>
            </View>

            {items.map((item, idx) => (
              <View key={idx} style={styles.itemCard}>
                <View style={styles.itemCardTop}>
                  <Text style={styles.itemIdx}>Item #{idx + 1}</Text>
                  {items.length > 1 ? (
                    <TouchableOpacity onPress={() => removeItem(idx)} hitSlop={8}>
                      <Trash2 size={16} color={C.danger} />
                    </TouchableOpacity>
                  ) : null}
                </View>
                <FormField
                  label="Item / Milestone Name"
                  value={item.title}
                  onChangeText={(v) => updateItem(idx, 'title', v)}
                  placeholder="e.g. Advance Payment / Phase 1"
                />
                <FormField
                  label="Description"
                  value={item.description}
                  onChangeText={(v) => updateItem(idx, 'description', v)}
                  placeholder="Scope or billing description..."
                  multiline
                />
                <FormField
                  label="Amount (₹)"
                  value={item.amount}
                  onChangeText={(v) => updateItem(idx, 'amount', v)}
                  placeholder="25000"
                  keyboardType="numeric"
                />
              </View>
            ))}

            <View style={styles.totalBar}>
              <View style={styles.totalLeft}>
                <IndianRupee size={16} color={C.caramelText} />
                <Text style={styles.totalLabel}>Total Invoice Amount</Text>
              </View>
              <Text style={styles.totalValue}>{formatAmount(totalAmount)}</Text>
            </View>

            {/* Notes */}
            <FormField
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Payment instructions..."
              multiline
              numberOfLines={4}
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
              <Text style={styles.submitText}>
                {isEdit ? 'Update & Export PDF' : 'Save & Export PDF'}
              </Text>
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
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'Outfit-Bold',
    color: C.text,
    marginTop: 6,
    marginBottom: 10,
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 8,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.caramelBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addBtnText: {
    fontSize: 12,
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
  itemCard: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  itemCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemIdx: { fontSize: 12, fontFamily: 'Outfit-Bold', color: C.caramelText },
  totalBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.caramelBg,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  totalLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  totalLabel: { fontSize: 14, fontFamily: 'Outfit-SemiBold', color: C.text },
  totalValue: { fontSize: 17, fontFamily: 'Outfit-Bold', color: C.caramelText },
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
