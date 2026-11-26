import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Alert, StatusBar, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, Receipt } from 'lucide-react-native';
import { shareOrPrintPdf } from '@/utils/pdfShare';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import DataView from '@/components/DataView';
import { toast } from '@/components/ui/ToastProvider';
import {
  InvoiceCard,
  InvoiceTile,
  getInvoiceTableColumns,
} from '@/components/documentation/InvoiceItems';
import InvoiceFormModal from '@/components/documentation/InvoiceFormModal';
import InvoiceDetailModal from '@/components/documentation/InvoiceDetailModal';
import { buildInvoiceHtml } from '@/components/documentation/invoicePdfTemplate';

export default function InvoicesScreen() {
  const insets = useSafeAreaInsets();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [detailInvoice, setDetailInvoice] = useState(null);

  const openNewModal = () => {
    setEditingInvoice(null);
    setFormOpen(true);
  };

  const openEditModal = (invoice) => {
    setEditingInvoice(invoice);
    setFormOpen(true);
  };

  const fetchInvoices = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_INVOICES);
      const data = await res.json();

      if (res.status === 404) {
        setInvoices([]);
        return;
      }
      setInvoices(data.success && Array.isArray(data.data) ? data.data : []);
    } catch {
      toast.error('Connection Issue', 'Unable to fetch invoices right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const filtered = useMemo(() => {
    if (!search.trim()) return invoices;
    const q = search.toLowerCase();
    return invoices.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.invoiceNumber?.toLowerCase().includes(q) ||
        item.quotationNumber?.toLowerCase().includes(q) ||
        item.clientDetails?.organizationName?.toLowerCase().includes(q) ||
        item.clientDetails?.clientName?.toLowerCase().includes(q)
    );
  }, [invoices, search]);

  const handleSharePdf = async (invoice) => {
    try {
      const html = buildInvoiceHtml(invoice);
      const safeClient = (
        invoice.clientDetails?.organizationName ||
        invoice.clientDetails?.clientName ||
        'client'
      )
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_');

      await shareOrPrintPdf({
        html,
        fileName: `${safeClient}_invoice`,
      });
    } catch {
      toast.error('PDF Failed', 'Could not generate invoice PDF.');
    }
  };

  const handleDelete = (invoice) => {
    Alert.alert(
      'Delete Invoice',
      `Remove ${invoice.invoiceNumber} (${invoice.title}) permanently?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await authFetch(ENDPOINTS.DELETE_INVOICE(invoice._id), {
                method: 'DELETE',
              });
              const data = await res.json();
              if (!res.ok || !data.success) {
                throw new Error(data.message || 'Delete failed');
              }
              setInvoices((prev) => prev.filter((x) => x._id !== invoice._id));
              toast.success('Deleted', `${invoice.invoiceNumber} removed.`);
            } catch (err) {
              toast.error('Delete Failed', err.message || 'Could not delete invoice.');
            }
          },
        },
      ]
    );
  };

  const columns = useMemo(
    () =>
      getInvoiceTableColumns({
        onShare: handleSharePdf,
        onEdit: openEditModal,
        onDelete: handleDelete,
      }),
    []
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <PageHeader
        navTitle="Docs"
        heading="Invoices"
        subtitle="Create quotation-linked or manual invoices & export PDFs"
        actionLabel="New Invoice"
        actionIcon={
          <Plus size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 5 }} />
        }
        onActionPress={openNewModal}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search invoices by client, org, number, or title…"
      />

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id || item.invoiceNumber}
        defaultViewMode="list"
        loading={loading}
        loadingText="Loading invoices…"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchInvoices(true);
        }}
        bottomPadding={insets.bottom + 28}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'invoice' : 'invoices'}`}
        statusLabel="Cloud PDF Archive"
        onRowPress={(item) => setDetailInvoice(item)}
        renderListItem={(item) => (
          <InvoiceCard
            item={item}
            onPress={() => setDetailInvoice(item)}
            onShare={() => handleSharePdf(item)}
            onEdit={() => openEditModal(item)}
            onDelete={() => handleDelete(item)}
          />
        )}
        renderTileItem={(item) => (
          <InvoiceTile
            item={item}
            onPress={() => setDetailInvoice(item)}
            onShare={() => handleSharePdf(item)}
          />
        )}
        tableColumns={columns}
        ListEmptyComponent={
          <EmptyState
            icon={<Receipt size={28} color={C.caramelText} />}
            title={search ? 'No matching invoices' : 'No invoices yet'}
            message={
              search
                ? 'Try adjusting your search query.'
                : 'Create an invoice from an existing quotation or enter one manually.'
            }
            actionLabel={search ? 'Clear Search' : 'Create Invoice'}
            actionVariant={search ? 'secondary' : 'primary'}
            actionIcon={
              search ? null : (
                <Plus size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 6 }} />
              )
            }
            onAction={search ? () => setSearch('') : openNewModal}
          />
        }
      />

      <InvoiceFormModal
        visible={formOpen}
        editingInvoice={editingInvoice}
        onClose={() => {
          setFormOpen(false);
          setEditingInvoice(null);
        }}
        onSaved={() => fetchInvoices(true)}
      />

      <InvoiceDetailModal
        invoice={detailInvoice}
        onClose={() => setDetailInvoice(null)}
        onShare={handleSharePdf}
        onEdit={openEditModal}
        onDelete={handleDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
});
