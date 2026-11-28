import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Switch,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import { shareOrPrintPdf } from '@/utils/pdfShare';
import {
  X,
  ArrowLeft,
  Building2,
  User,
  Phone,
  Mail,
  FileSpreadsheet,
  Plus,
  Trash2,
  IndianRupee,
  FileText,
  ArrowRight,
  Info,
  ChevronDown,
  Check,
  Repeat,
  Layers,
} from 'lucide-react-native';

import { C, formatAmount } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached, invalidateCache } from '@/utils/cache';
import FormField from '@/components/ui/FormField';
import SearchablePickerModal from '@/components/ui/SearchablePickerModal';
import { toast } from '@/components/ui/ToastProvider';
import { buildQuotationHtml } from './quotationPdfTemplate';

const BILLING_OPTIONS = ['One-Time', 'Weekly', 'Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'];
const EMPTY_ITEM = () => ({ title: '', description: '', billing: 'One-Time', amount: '' });
const EMPTY_DELIVERABLE = () => ({ title: '', description: '' });

export default function QuotationFormModal({
  visible = true,
  editingQuotation,
  onClose,
  onSaved,
  asScreen = false,
}) {
  const isEdit = Boolean(editingQuotation);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isWide = width >= 680;

  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [services, setServices] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [selectedClientId, setSelectedClientId] = useState('');
  const [orgName, setOrgName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');

  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [serviceDepartment, setServiceDepartment] = useState('');
  const [title, setTitle] = useState('');
  const [items, setItems] = useState([EMPTY_ITEM()]);
  const [billingPickerIdx, setBillingPickerIdx] = useState(null);

  const [includeDeliverables, setIncludeDeliverables] = useState(false);
  const [deliverables, setDeliverables] = useState([EMPTY_DELIVERABLE()]);

  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');

  const [authPersonName, setAuthPersonName] = useState('');
  const [includeCoordinator, setIncludeCoordinator] = useState(false);
  const [coordName, setCoordName] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (editingQuotation) {
      const cd = editingQuotation.clientDetails || {};
      setSelectedClientId(editingQuotation.clientId || '');
      setOrgName(cd.organizationName || '');
      setClientName(cd.clientName || '');
      setClientPhone(cd.clientPhone || '');
      setClientEmail(cd.clientEmail || '');
      setSelectedServiceId(editingQuotation.serviceId || '');
      setServiceName(editingQuotation.serviceName || '');
      setServiceDepartment('');
      setTitle(editingQuotation.title || '');
      setItems(
        Array.isArray(editingQuotation.items) && editingQuotation.items.length > 0
          ? editingQuotation.items.map((it) => ({
              title: it.title || '',
              description: it.description || '',
              billing: it.billing || 'One-Time',
              amount: it.amount !== undefined && it.amount !== null ? String(it.amount) : '',
            }))
          : [EMPTY_ITEM()]
      );
      setBillingPickerIdx(null);
      setIncludeDeliverables(Boolean(editingQuotation.includeDeliverables));
      setDeliverables(
        Array.isArray(editingQuotation.deliverables) && editingQuotation.deliverables.length > 0
          ? editingQuotation.deliverables.map((d) => ({
              title: d.title || '',
              description: d.description || '',
            }))
          : [EMPTY_DELIVERABLE()]
      );
      setNotes(editingQuotation.notes || '');
      setTerms(editingQuotation.terms || '');
      setAuthPersonName(editingQuotation.signatures?.authorizedPerson?.name || '');
      const hasCoord =
        editingQuotation.includeCoordinator !== undefined
          ? Boolean(editingQuotation.includeCoordinator)
          : Boolean(editingQuotation.signatures?.coordinator?.name);
      setIncludeCoordinator(hasCoord);
      setCoordName(editingQuotation.signatures?.coordinator?.name || '');
    } else {
      // Reset form on open for new quotation
      setSelectedClientId('');
      setOrgName('');
      setClientName('');
      setClientPhone('');
      setClientEmail('');
      setSelectedServiceId('');
      setServiceName('');
      setServiceDepartment('');
      setTitle('');
      setItems([EMPTY_ITEM()]);
      setBillingPickerIdx(null);
      setIncludeDeliverables(false);
      setDeliverables([EMPTY_DELIVERABLE()]);
      setNotes('');
      setTerms('');
      setAuthPersonName('');
      setIncludeCoordinator(false);
      setCoordName('');
    }

    // Load clients, leads & services instantly from cache, then refresh in background
    Promise.all([
      getCached('clients'),
      getCached('leads'),
      getCached('services'),
    ]).then(([cCached, lCached, sCached]) => {
      if (Array.isArray(cCached)) setClients(cCached);
      if (Array.isArray(lCached)) setLeads(lCached);
      if (Array.isArray(sCached)) setServices(sCached);
    });

    Promise.all([
      authFetch(ENDPOINTS.GET_CLIENTS).then((r) => r.json()).catch(() => null),
      authFetch(ENDPOINTS.GET_LEADS).then((r) => r.json()).catch(() => null),
      authFetch(ENDPOINTS.GET_SERVICES).then((r) => r.json()).catch(() => null),
    ]).then(([cRes, lRes, sRes]) => {
      if (cRes?.success && Array.isArray(cRes.data)) {
        setClients(cRes.data);
        setCached('clients', cRes.data);
      }
      if (lRes?.success && Array.isArray(lRes.data)) {
        setLeads(lRes.data);
        setCached('leads', lRes.data);
      }
      if (sRes?.success && Array.isArray(sRes.data)) {
        setServices(sRes.data);
        setCached('services', sRes.data);
      }
    });
  }, [visible, editingQuotation]);

  const clientAndLeadOptions = useMemo(() => {
    const clientItems = clients.map((c) => ({
      ...c,
      _pickerId: `client_${c._id}`,
      _type: 'Client',
      _displayOrg: c.organizationName || c.clientName || '',
      _displayName: c.clientName || '',
      _phone: c.clientPhone || c.phone || '',
      _email: c.clientEmail || c.email || '',
    }));
    const leadItems = leads.map((l) => ({
      ...l,
      _pickerId: `lead_${l._id}`,
      _type: 'Lead',
      _displayOrg: l.organizationName || '',
      _displayName: l.ownerName || '',
      _phone: l.phone || '',
      _email: l.email || '',
    }));
    return [...clientItems, ...leadItems];
  }, [clients, leads]);

  const handleSelectClientOrLead = (item) => {
    if (item._type === 'Client') {
      setSelectedClientId(item._id);
    } else {
      setSelectedClientId('');
    }
    setOrgName(item._displayOrg || '');
    setClientName(item._displayName || '');
    setClientPhone(item._phone || '');
    setClientEmail(item._email || '');
  };

  const handleSelectClient = (client) => {
    setSelectedClientId(client._id);
    setOrgName(client.organizationName || '');
    setClientName(client.clientName || '');
    setClientPhone(client.clientPhone || '');
    setClientEmail(client.clientEmail || '');
  };

  const handleSelectService = (svc) => {
    setSelectedServiceId(svc._id);
    setServiceName(svc.name || '');
    setServiceDepartment(svc.department || '');
    if (svc.terms) {
      setTerms(svc.terms);
      toast.info('Terms Loaded', `Terms & conditions fetched from ${svc.name}.`);
    }
  };

  const updateItem = (idx, key, val) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [key]: val } : it)));
  };

  const addItem = () => setItems((prev) => [...prev, EMPTY_ITEM()]);
  const removeItem = (idx) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateDeliverable = (idx, key, val) => {
    setDeliverables((prev) => prev.map((it, i) => (i === idx ? { ...it, [key]: val } : it)));
  };
  const addDeliverable = () => setDeliverables((prev) => [...prev, EMPTY_DELIVERABLE()]);
  const removeDeliverable = (idx) => {
    if (deliverables.length === 1) return;
    setDeliverables((prev) => prev.filter((_, i) => i !== idx));
  };

  const totalAmount = useMemo(
    () =>
      items
        .filter((it) => (it.billing || 'One-Time').toLowerCase() === 'one-time')
        .reduce((sum, it) => sum + (Number(it.amount) || 0), 0),
    [items]
  );

  const handleGenerateAndSave = async () => {
    if (!orgName.trim() || !clientName.trim() || !clientPhone.trim()) {
      toast.error('Client Required', 'Please select or enter client organization, name, and phone.');
      return;
    }
    if (!serviceName.trim()) {
      toast.error('Service Required', 'Please select a service for this quotation.');
      return;
    }
    if (!title.trim()) {
      toast.error('Title Required', 'Please enter a quotation title.');
      return;
    }

    const validItems = items.filter((it) => it.title.trim() && String(it.amount ?? '').trim() !== '');
    if (validItems.length === 0) {
      toast.error('Items Required', 'Add at least one deliverable item with a title and amount.');
      return;
    }
    if (!authPersonName.trim()) {
      toast.error('Authorized Person', 'Please enter Authorized Person name for e-sign.');
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date();
      let qNum = editingQuotation?.quotationNumber;

      if (!qNum) {
        qNum =
          serviceDepartment.toLowerCase().includes('development') ||
          serviceName.toLowerCase().includes('development')
            ? 'SD-01'
            : 'DM-01';

        try {
          const numRes = await authFetch(
            ENDPOINTS.NEXT_QUOTATION_NUMBER(serviceDepartment, serviceName)
          );
          const numData = await numRes.json();
          if (numData?.success && numData?.data?.quotationNumber) {
            qNum = numData.data.quotationNumber;
          }
        } catch {
          // Use fallback prefix if offline
        }
      }

      const quotationPayload = {
        quotationNumber: qNum,
        clientId: selectedClientId || undefined,
        clientDetails: {
          organizationName: orgName.trim(),
          clientName: clientName.trim(),
          clientPhone: clientPhone.trim(),
          clientEmail: clientEmail.trim(),
        },
        serviceId: selectedServiceId || undefined,
        serviceName: serviceName.trim(),
        serviceDepartment: serviceDepartment.trim(),
        title: title.trim(),
        items: validItems.map((it) => {
          const rawAmt = String(it.amount ?? '').trim();
          const numAmt = Number(rawAmt);
          return {
            title: it.title.trim(),
            description: it.description.trim(),
            billing: it.billing || 'One-Time',
            amount: rawAmt && !Number.isNaN(numAmt) ? numAmt : rawAmt,
          };
        }),
        includeDeliverables,
        deliverables: includeDeliverables
          ? deliverables
              .filter((d) => d.title.trim())
              .map((d) => ({
                title: d.title.trim(),
                description: d.description.trim(),
              }))
          : [],
        includeCoordinator,
        notes: notes.trim(),
        terms: terms.trim(),
        signatures: {
          authorizedPerson: {
            name: authPersonName.trim(),
            signatureSvg: '',
          },
          coordinator: {
            name: includeCoordinator ? coordName.trim() : '',
            signatureSvg: '',
          },
          clientApprover: { name: '' },
        },
        createdAt: now.toISOString(),
      };

      // 1. Generate clean PDF file + base64
      const html = buildQuotationHtml(quotationPayload);
      const { uri, base64 } = await Print.printToFileAsync({
        html,
        base64: true,
      });

      // 2. Save or update quotation immediately in DB (fast, non-blocking)
      const url = isEdit
        ? ENDPOINTS.UPDATE_QUOTATION(editingQuotation._id)
        : ENDPOINTS.CREATE_QUOTATION;

      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quotationPayload),
      });

      const data = await res.json();
      if (!data.success) {
        toast.error(isEdit ? 'Update Failed' : 'Save Failed', data.message || 'Could not save quotation.');
        return;
      }

      const savedId = data.data?._id || editingQuotation?._id;
      invalidateCache('quotations');

      onClose();
      onSaved();
      toast.success(
        isEdit ? 'Quotation Updated' : 'Quotation Ready',
        isEdit
          ? `${qNum} updated! Syncing PDF in background.`
          : 'Quotation saved & ready to share.'
      );

      // 3. Upload PDF to Cloudinary in background without blocking the user
      if (savedId && base64) {
        authFetch(ENDPOINTS.UPLOAD_QUOTATION_PDF(savedId), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pdfBase64: `data:application/pdf;base64,${base64}`,
          }),
        })
          .then(() => invalidateCache('quotations'))
          .catch(() => {});
      }

      const safeClient = (orgName || clientName || 'client')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      // 3. Open native download/share sheet (with Print fallback)
      await shareOrPrintPdf({
        html,
        fileName: `${safeClient}_quotation`,
        base64,
        uri,
      });
    } catch (err) {
      console.error('Quotation error:', err);
      toast.error('Error', 'Unable to generate or upload quotation PDF.');
    } finally {
      setSubmitting(false);
    }
  };

  const formBody = (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={asScreen ? { flex: 1, width: '100%' } : { flexShrink: 1, width: '100%' }}
    >
      {!asScreen ? <View style={s.dragHandle} /> : null}

      <View style={[s.sheetHeader, asScreen && { paddingHorizontal: 18, paddingVertical: 14, marginBottom: 0, backgroundColor: C.card }]}>
        {asScreen ? (
          <TouchableOpacity onPress={onClose} style={[s.closeBtn, { marginRight: 12 }]} hitSlop={8}>
            <ArrowLeft size={18} color={C.text} />
          </TouchableOpacity>
        ) : null}
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={s.sheetTitle}>
            {isEdit ? `Edit ${editingQuotation.quotationNumber}` : 'New Quotation'}
          </Text>
          <Text style={s.sheetSub}>
            {isEdit
              ? 'Update quotation details and regenerate signed PDF'
              : 'Generate a signed PDF quotation & store it in Cloudinary'}
          </Text>
        </View>
        {!asScreen ? (
          <TouchableOpacity onPress={onClose} style={s.closeBtn}>
            <X size={16} color={C.textSub} />
          </TouchableOpacity>
        ) : null}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: asScreen ? (width < 360 ? 16 : 20) : 0,
          paddingTop: asScreen ? 16 : 0,
          paddingBottom: insets.bottom + 24,
        }}
      >
              {/* 1. Searchable Client & Lead Picker */}
              <SearchablePickerModal
                label="Search Client or Lead (Quick Fill)"
                placeholder="Search clients or leads by org, contact or phone..."
                searchPlaceholder="Search client or lead name, org, phone..."
                items={clientAndLeadOptions}
                selectedId={selectedClientId ? `client_${selectedClientId}` : ''}
                onSelect={handleSelectClientOrLead}
                getId={(item) => item._pickerId}
                getBadge={(item) => item._type}
                getLabel={(item) => item._displayOrg}
                getSubLabel={(item) =>
                  [item._displayName, item._phone].filter(Boolean).join(' • ')
                }
                filterFn={(item, query) => {
                  return (
                    (item._displayOrg || '').toLowerCase().includes(query) ||
                    (item._displayName || '').toLowerCase().includes(query) ||
                    (item._phone || '').includes(query) ||
                    (item._email || '').toLowerCase().includes(query)
                  );
                }}
                emptyText="No matching clients or leads found"
              />

              <FormField
                label="Organization Name"
                icon={<Building2 size={15} color={C.textSub} />}
                value={orgName}
                onChangeText={setOrgName}
                placeholder="Client company name"
                autoCapitalize="words"
                required
              />
              <FormField
                label="Client Contact Name"
                icon={<User size={15} color={C.textSub} />}
                value={clientName}
                onChangeText={setClientName}
                placeholder="Contact person"
                autoCapitalize="words"
                required
              />
              <FormField
                label="Client Phone"
                icon={<Phone size={15} color={C.textSub} />}
                value={clientPhone}
                onChangeText={setClientPhone}
                placeholder="Mobile number"
                keyboardType="phone-pad"
                required
              />
              <FormField
                label="Client Email"
                icon={<Mail size={15} color={C.textSub} />}
                value={clientEmail}
                onChangeText={setClientEmail}
                placeholder="client@company.com (optional)"
                keyboardType="email-address"
              />

              {/* 2. Select Service (Fetches Terms) */}
              <View style={s.sectionBlock}>
                <Text style={s.sectionLabel}>
                  Select Service <Text style={{ color: C.coral }}>*</Text>
                </Text>
                {services.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.chipsRow}
                  >
                    {services.map((svc) => {
                      const active = selectedServiceId === svc._id;
                      return (
                        <TouchableOpacity
                          key={svc._id}
                          style={[s.chip, active && s.chipActive]}
                          onPress={() => handleSelectService(svc)}
                          activeOpacity={0.75}
                        >
                          <Text style={[s.chipText, active && s.chipTextActive]}>
                            {svc.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                ) : (
                  <Text style={s.helperNote}>
                    No saved services found. You can still type a service name below.
                  </Text>
                )}
              </View>

              <FormField
                label="Selected Service"
                icon={<FileSpreadsheet size={15} color={C.textSub} />}
                value={serviceName}
                onChangeText={setServiceName}
                placeholder="Service name"
                autoCapitalize="words"
                required
              />

              {/* 3. Quotation Title */}
              <FormField
                label="Quotation Title"
                icon={<FileText size={15} color={C.textSub} />}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Q1 Performance Marketing Proposal"
                autoCapitalize="sentences"
                required
              />

              {/* 4. Quotation Content (Items) */}
              <View style={s.itemsHeader}>
                <Text style={s.sectionLabel}>
                  Quotation Content <Text style={{ color: C.coral }}>*</Text>
                </Text>
                <TouchableOpacity style={s.addItemBtn} onPress={addItem} activeOpacity={0.8}>
                  <Plus size={13} color={C.caramelText} style={{ marginRight: 4 }} />
                  <Text style={s.addItemText}>Add Item</Text>
                </TouchableOpacity>
              </View>

              {items.map((item, idx) => (
                <View key={idx} style={s.itemCard}>
                  <View style={s.itemCardTop}>
                    <Text style={s.itemIndex}>Item #{idx + 1}</Text>
                    {items.length > 1 ? (
                      <TouchableOpacity onPress={() => removeItem(idx)}>
                        <Trash2 size={14} color={C.danger} />
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  <FormField
                    label="Title"
                    value={item.title}
                    onChangeText={(v) => updateItem(idx, 'title', v)}
                    placeholder="Deliverable title"
                    autoCapitalize="sentences"
                    required
                  />
                  <FormField
                    label="Description"
                    value={item.description}
                    onChangeText={(v) => updateItem(idx, 'description', v)}
                    placeholder="Scope & details"
                    autoCapitalize="sentences"
                    multiline
                    numberOfLines={2}
                  />
                  {/* Billing Dropdown */}
                  <View style={s.dropdownFieldWrap}>
                    <Text style={s.dropdownLabel}>Billing</Text>
                    <TouchableOpacity
                      style={s.dropdownTrigger}
                      onPress={() => setBillingPickerIdx(idx)}
                      activeOpacity={0.8}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Repeat size={14} color={C.caramelText} />
                        <Text style={s.dropdownValue}>{item.billing || 'One-Time'}</Text>
                      </View>
                      <ChevronDown size={16} color={C.textSub} />
                    </TouchableOpacity>
                  </View>

                  <FormField
                    label="Amount / Price"
                    icon={<IndianRupee size={14} color={C.textSub} />}
                    value={item.amount}
                    onChangeText={(v) => updateItem(idx, 'amount', v)}
                    placeholder="e.g. 6000 or 10% of dev. cost"
                    keyboardType="default"
                    autoCapitalize="none"
                    required
                  />
                </View>
              ))}

              <View style={s.totalStrip}>
                <Text style={s.totalStripLabel}>Total Quotation Amount (One-Time)</Text>
                <Text style={s.totalStripVal}>{formatAmount(totalAmount) || '₹ 0'}</Text>
              </View>

              {/* Deliverables & Description Toggle */}
              <View style={s.switchCard}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Layers size={14} color={C.caramelText} />
                    <Text style={s.switchTitle}>Deliverables &amp; Description</Text>
                  </View>
                  <Text style={s.switchSub}>
                    Show a dedicated Deliverables table in the quotation PDF
                  </Text>
                </View>
                <Switch
                  value={includeDeliverables}
                  onValueChange={setIncludeDeliverables}
                  trackColor={{ false: C.border, true: C.caramelBorder }}
                  thumbColor={includeDeliverables ? C.caramel : '#F4F4F5'}
                />
              </View>

              {includeDeliverables ? (
                <View style={{ marginBottom: 6 }}>
                  <View style={s.itemsHeader}>
                    <Text style={s.sectionLabel}>Deliverables List</Text>
                    <TouchableOpacity style={s.addItemBtn} onPress={addDeliverable} activeOpacity={0.8}>
                      <Plus size={13} color={C.caramelText} style={{ marginRight: 4 }} />
                      <Text style={s.addItemText}>Add Deliverable</Text>
                    </TouchableOpacity>
                  </View>

                  {deliverables.map((deliv, idx) => (
                    <View key={idx} style={s.itemCard}>
                      <View style={s.itemCardTop}>
                        <Text style={s.itemIndex}>Deliverable #{idx + 1}</Text>
                        {deliverables.length > 1 ? (
                          <TouchableOpacity onPress={() => removeDeliverable(idx)}>
                            <Trash2 size={14} color={C.danger} />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                      <FormField
                        label="Deliverable Title"
                        value={deliv.title}
                        onChangeText={(v) => updateDeliverable(idx, 'title', v)}
                        placeholder="e.g. Custom Landing Page UI"
                        autoCapitalize="sentences"
                      />
                      <FormField
                        label="Description"
                        value={deliv.description}
                        onChangeText={(v) => updateDeliverable(idx, 'description', v)}
                        placeholder="Details of what will be delivered"
                        autoCapitalize="sentences"
                        multiline
                        numberOfLines={2}
                      />
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 5. Notes & Terms */}
              <FormField
                label="Notes"
                value={notes}
                onChangeText={setNotes}
                placeholder="Optional validity or kickoff remarks…"
                autoCapitalize="sentences"
                multiline
                numberOfLines={3}
              />

              <FormField
                label="Terms & Conditions"
                value={terms}
                onChangeText={setTerms}
                placeholder="Select a service above or enter terms…"
                autoCapitalize="sentences"
                multiline
                numberOfLines={4}
              />

              {/* 6. E-Signatures */}
              <Text style={s.sigSectionTitle}>Authorization & E-Signatures</Text>

              <FormField
                label="Authorized Person Name"
                icon={<User size={15} color={C.textSub} />}
                value={authPersonName}
                onChangeText={setAuthPersonName}
                placeholder="Enter Authorized Person name"
                autoCapitalize="words"
                required
              />

              {/* Co-Ordinator Toggle */}
              <View style={s.switchCard}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <User size={14} color={C.caramelText} />
                    <Text style={s.switchTitle}>Include Co-Ordinator Sign</Text>
                  </View>
                  <Text style={s.switchSub}>
                    Only show Co-ordinator signature &amp; space in PDF when enabled
                  </Text>
                </View>
                <Switch
                  value={includeCoordinator}
                  onValueChange={setIncludeCoordinator}
                  trackColor={{ false: C.border, true: C.caramelBorder }}
                  thumbColor={includeCoordinator ? C.caramel : '#F4F4F5'}
                />
              </View>

              {includeCoordinator ? (
                <FormField
                  label="Co-Ordinator Name"
                  icon={<User size={15} color={C.textSub} />}
                  value={coordName}
                  onChangeText={setCoordName}
                  placeholder="Enter Co-Ordinator name"
                  autoCapitalize="words"
                />
              ) : null}

              <View style={s.approverNote}>
                <Info size={14} color={C.caramelText} style={{ marginRight: 8 }} />
                <Text style={s.approverNoteText}>
                  Client Approver signature box will remain blank on the PDF for client sign-off.
                </Text>
              </View>

              {/* Submit */}
              <TouchableOpacity
                style={[s.submitBtn, submitting && { opacity: 0.8 }]}
                onPress={handleGenerateAndSave}
                activeOpacity={0.88}
                disabled={submitting}
              >
                <LinearGradient
                  colors={[C.caramel, C.caramelDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.submitGrad}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={s.submitText}>
                        {isEdit ? 'Update PDF & Save' : 'Generate PDF & Save'}
                      </Text>
                      <ArrowRight size={15} color="#FFFFFF" strokeWidth={2.2} style={{ marginLeft: 6 }} />
                    </View>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
  );

  const billingPickerModal = (
      <Modal
        visible={billingPickerIdx !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setBillingPickerIdx(null)}
      >
        <View style={s.pickerOverlay}>
          <TouchableOpacity
            style={s.backdrop}
            activeOpacity={1}
            onPress={() => setBillingPickerIdx(null)}
          />
          <View style={s.pickerCard}>
            <Text style={s.pickerTitle}>Select Billing Cycle</Text>
            {BILLING_OPTIONS.map((opt) => {
              const currentBilling =
                billingPickerIdx !== null ? items[billingPickerIdx]?.billing : 'One-Time';
              const selected = currentBilling === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[s.pickerOption, selected && s.pickerOptionActive]}
                  onPress={() => {
                    if (billingPickerIdx !== null) {
                      updateItem(billingPickerIdx, 'billing', opt);
                    }
                    setBillingPickerIdx(null);
                  }}
                  activeOpacity={0.75}
                >
                  <Text style={[s.pickerOptionText, selected && s.pickerOptionTextActive]}>
                    {opt}
                  </Text>
                  {selected ? <Check size={16} color={C.caramelText} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>
  );

  if (asScreen) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
        {formBody}
        {billingPickerModal}
      </SafeAreaView>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.overlay}>
        <TouchableOpacity style={s.backdrop} onPress={onClose} activeOpacity={1} />

        <Animated.View
          entering={SlideInDown.duration(300)}
          style={[
            s.sheet,
            {
              maxWidth: isWide ? 600 : '100%',
              maxHeight: height * 0.9,
              paddingHorizontal: width < 360 ? 16 : 22,
            },
          ]}
        >
          {formBody}
        </Animated.View>
      </View>

      {billingPickerModal}
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(17, 22, 37, 0.45)' },
  sheet: {
    width: '100%',
    backgroundColor: C.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderLight,
  },
  sheetTitle: { fontFamily: 'Outfit-Bold', fontSize: 20, color: C.text },
  sheetSub: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub, marginTop: 2 },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBlock: { marginBottom: 14 },
  sectionLabel: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.text, marginBottom: 6 },
  chipsRow: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: C.inputBg,
    borderWidth: 1.2,
    borderColor: C.border,
  },
  chipActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  chipText: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub },
  chipTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  helperNote: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textMuted },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9,
  },
  addItemText: { fontFamily: 'Outfit-SemiBold', fontSize: 12, color: C.caramelText },
  itemCard: {
    backgroundColor: '#FAF9F7',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    marginBottom: 12,
  },
  itemCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemIndex: { fontFamily: 'Outfit-Bold', fontSize: 12.5, color: C.caramelText },
  totalStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.text,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 16,
  },
  totalStripLabel: { fontFamily: 'Outfit-SemiBold', fontSize: 13, color: '#FFFFFF' },
  totalStripVal: { fontFamily: 'Outfit-Bold', fontSize: 16, color: C.caramelBg },
  sigSectionTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15,
    color: C.text,
    marginTop: 6,
    marginBottom: 12,
  },
  approverNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },
  approverNoteText: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.caramelText, flex: 1 },
  submitBtn: { borderRadius: 14, overflow: 'hidden', marginTop: 4 },
  submitGrad: { paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  submitText: { fontFamily: 'Outfit-Bold', fontSize: 15, color: '#FFFFFF' },
  dropdownFieldWrap: { marginBottom: 14 },
  dropdownLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.text,
    marginBottom: 6,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.inputBg,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: C.border,
    paddingHorizontal: 13,
    height: 46,
  },
  dropdownValue: {
    fontFamily: 'Outfit-Medium',
    fontSize: 14,
    color: C.text,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.inputBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  switchTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 13.5, color: C.text },
  switchSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textSub, marginTop: 2 },
  pickerOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  pickerCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    gap: 6,
  },
  pickerTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 16,
    color: C.text,
    marginBottom: 6,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: C.inputBg,
  },
  pickerOptionActive: {
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
  },
  pickerOptionText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 14,
    color: C.text,
  },
  pickerOptionTextActive: {
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
});
