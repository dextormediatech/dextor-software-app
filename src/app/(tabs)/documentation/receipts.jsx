import React, { useState, useCallback, useMemo } from 'react';
import { View, Alert, StatusBar, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, FileCheck } from 'lucide-react-native';
import { shareOrPrintPdf } from '@/utils/pdfShare';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import DataView from '@/components/DataView';
import { toast } from '@/components/ui/ToastProvider';
import {
  ReceiptCard,
  ReceiptTile,
  getReceiptTableColumns,
} from '@/components/documentation/Receipt/ReceiptItems';
import ReceiptDetailModal from '@/components/documentation/Receipt/ReceiptDetailModal';
import { buildReceiptHtml } from '@/components/documentation/Receipt/receiptPdfTemplate';

export default function ReceiptsScreen() {
  const insets = useSafeAreaInsets();
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const [detailReceipt, setDetailReceipt] = useState(null);

  const openNewModal = () => router.push('/documentation/receipt-form');
  const openEditModal = (receipt) =>
    router.push({
      pathname: '/documentation/receipt-form',
      params: { id: receipt._id },
    });

  const fetchReceipts = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_RECEIPTS);
      const data = await res.json();

      if (res.status === 404) {
        setReceipts([]);
        return;
      }
      setReceipts(data.success && Array.isArray(data.data) ? data.data : []);
    } catch {
      toast.error('Connection Issue', 'Unable to fetch receipts right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchReceipts(receipts.length > 0);
    }, [fetchReceipts])
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return receipts;
    const q = search.toLowerCase();
    return receipts.filter(
      (item) =>
        item.receiptNumber?.toLowerCase().includes(q) ||
        item.invoiceNumber?.toLowerCase().includes(q) ||
        item.paymentMode?.toLowerCase().includes(q) ||
        item.clientDetails?.organizationName?.toLowerCase().includes(q) ||
        item.clientDetails?.clientName?.toLowerCase().includes(q)
    );
  }, [receipts, search]);

  const handleSharePdf = async (receipt) => {
    try {
      const html = buildReceiptHtml(receipt);
      const safeClient = (
        receipt.clientDetails?.organizationName ||
        receipt.clientDetails?.clientName ||
        'client'
      )
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_');

      await shareOrPrintPdf({
        html,
        fileName: `${safeClient}_receipt`,
      });
    } catch {
      toast.error('PDF Failed', 'Could not generate receipt PDF.');
    }
  };

  const handleDelete = (receipt) => {
    Alert.alert(
      'Delete Receipt',
      `Remove ${receipt.receiptNumber}? Linked invoice balance will be updated automatically.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await authFetch(ENDPOINTS.DELETE_RECEIPT(receipt._id), {
                method: 'DELETE',
              });
              const data = await res.json();
              if (!res.ok || !data.success) {
                throw new Error(data.message || 'Delete failed');
              }
              setReceipts((prev) => prev.filter((x) => x._id !== receipt._id));
              toast.success('Deleted', `${receipt.receiptNumber} removed.`);
            } catch (err) {
              toast.error('Delete Failed', err.message || 'Could not delete receipt.');
            }
          },
        },
      ]
    );
  };

  const columns = useMemo(
    () =>
      getReceiptTableColumns({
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
        heading="Payment Receipts"
        subtitle="Record client payments"
        actionLabel="New Receipt"
        actionIcon={
          <Plus size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 5 }} />
        }
        onActionPress={openNewModal}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search receipts by client, org, invoice #, or mode…"
      />

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id || item.receiptNumber}
        defaultViewMode="list"
        loading={loading}
        loadingText="Loading receipts…"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchReceipts(true);
        }}
        bottomPadding={insets.bottom + 28}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'receipt' : 'receipts'}`}
        statusLabel="Cloud PDF Archive"
        onRowPress={(item) => setDetailReceipt(item)}
        renderListItem={(item) => (
          <ReceiptCard
            item={item}
            onPress={() => setDetailReceipt(item)}
            onShare={() => handleSharePdf(item)}
            onEdit={() => openEditModal(item)}
            onDelete={() => handleDelete(item)}
          />
        )}
        renderTileItem={(item) => (
          <ReceiptTile
            item={item}
            onPress={() => setDetailReceipt(item)}
            onShare={() => handleSharePdf(item)}
            onEdit={() => openEditModal(item)}
          />
        )}
        tableColumns={columns}
        ListEmptyComponent={
          <EmptyState
            icon={<FileCheck size={28} color={C.caramelText} />}
            title={search ? 'No matching receipts' : 'No payment receipts yet'}
            message={
              search
                ? 'Try adjusting your search query.'
                : 'Record a payment against an invoice or create a manual receipt.'
            }
            actionLabel={search ? 'Clear Search' : 'New Receipt'}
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

      <ReceiptDetailModal
        receipt={detailReceipt}
        onClose={() => setDetailReceipt(null)}
        onShare={handleSharePdf}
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
