import React, { useState, useCallback, useMemo } from 'react';
import { View, Alert, StatusBar, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Plus, FileSpreadsheet } from 'lucide-react-native';
import { shareOrPrintPdf } from '@/utils/pdfShare';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached, invalidateCache } from '@/utils/cache';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import DataView from '@/components/DataView';
import { toast } from '@/components/ui/ToastProvider';
import {
  QuotationCard,
  QuotationTile,
  getQuotationTableColumns,
} from '@/components/documentation/Quotation/QuotationItems';
import QuotationDetailModal from '@/components/documentation/Quotation/QuotationDetailModal';
import { buildQuotationHtml } from '@/components/documentation/Quotation/quotationPdfTemplate';

export default function QuotationsScreen() {
  const insets = useSafeAreaInsets();
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const [detailQuotation, setDetailQuotation] = useState(null);

  const openNewModal = () => {
    router.push('/documentation/quotation-form');
  };

  const openEditModal = (quotation) => {
    router.push({
      pathname: '/documentation/quotation-form',
      params: { id: quotation._id },
    });
  };

  const fetchQuotations = useCallback(async (isRefresh = false) => {
    const cached = await getCached('quotations');
    if (Array.isArray(cached) && !isRefresh) {
      setQuotations(cached);
      setLoading(false);
    }
    try {
      if (!isRefresh && !cached) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_QUOTATIONS);
      const data = await res.json();

      if (res.status === 404) {
        setQuotations([]);
        setCached('quotations', []);
        return;
      }
      const list = data.success && Array.isArray(data.data) ? data.data : [];
      setQuotations(list);
      setCached('quotations', list);
    } catch {
      if (!cached) toast.error('Connection Issue', 'Unable to fetch quotations right now.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchQuotations(quotations.length > 0);
    }, [fetchQuotations])
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return quotations;
    const q = search.toLowerCase();
    return quotations.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.quotationNumber?.toLowerCase().includes(q) ||
        item.serviceName?.toLowerCase().includes(q) ||
        item.clientDetails?.organizationName?.toLowerCase().includes(q) ||
        item.clientDetails?.clientName?.toLowerCase().includes(q)
    );
  }, [quotations, search]);

  const handleSharePdf = async (quotation) => {
    try {
      const html = buildQuotationHtml(quotation);
      const safeClient = (
        quotation.clientDetails?.organizationName ||
        quotation.clientDetails?.clientName ||
        'client'
      )
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      await shareOrPrintPdf({
        html,
        fileName: `${safeClient}_quotation`,
      });
    } catch {
      toast.error('PDF Error', 'Unable to generate PDF for sharing.');
    }
  };

  const handleToggleStatus = async (quotation, nextStatus) => {
    const prevList = quotations;
    setQuotations((prev) =>
      prev.map((q) => (q._id === quotation._id ? { ...q, status: nextStatus } : q))
    );
    try {
      const res = await authFetch(ENDPOINTS.UPDATE_QUOTATION_STATUS(quotation._id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Could not update status');
      }
      if (data.data) {
        setQuotations((prev) =>
          prev.map((q) => (q._id === quotation._id ? data.data : q))
        );
      }
      invalidateCache('quotations');
      toast.success('Updated', `${quotation.quotationNumber} marked ${nextStatus}.`);
    } catch (err) {
      setQuotations(prevList);
      toast.error('Update Failed', err.message || 'Unable to update quotation status.');
    }
  };

  const handleDelete = (quotation) => {
    Alert.alert(
      'Delete Quotation',
      `Are you sure you want to delete "${quotation.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await authFetch(ENDPOINTS.DELETE_QUOTATION(quotation._id), {
                method: 'DELETE',
              });
              const data = await res.json();
              if (data.success) {
                setQuotations((prev) => prev.filter((q) => q._id !== quotation._id));
                toast.success('Deleted', `${quotation.quotationNumber} has been removed.`);
              } else {
                toast.error('Action Failed', data.message || 'Unable to delete quotation.');
              }
            } catch {
              toast.error('Error', 'Connection issue while deleting quotation.');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <PageHeader
        navTitle="Docs"
        heading="Quotations"
        subtitle="Create signed client proposals, export PDFs & store in cloud"
        actionLabel="New Quote"
        actionIcon={<Plus size={14} color="#FFFFFF" strokeWidth={2.4} style={{ marginRight: 5 }} />}
        onActionPress={openNewModal}
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search quotations, clients, or services…"
      />

      <DataView
        data={filtered}
        keyExtractor={(item) => item._id || item.quotationNumber}
        defaultViewMode="list"
        loading={loading}
        loadingText="Loading quotations…"
        refreshing={refreshing}
        onRefresh={() => {
          setRefreshing(true);
          fetchQuotations(true);
        }}
        bottomPadding={insets.bottom + 28}
        countLabel={`${filtered.length} ${filtered.length === 1 ? 'quotation' : 'quotations'}`}
        statusLabel="Cloud PDF Archive"
        onRowPress={setDetailQuotation}
        renderListItem={(item, index) => (
          <QuotationCard
            item={item}
            index={index}
            onPress={setDetailQuotation}
            onSharePdf={handleSharePdf}
            onEdit={openEditModal}
            onDelete={handleDelete}
            onToggleStatus={handleToggleStatus}
          />
        )}
        renderTileItem={(item, index) => (
          <QuotationTile
            item={item}
            index={index}
            onPress={setDetailQuotation}
            onSharePdf={handleSharePdf}
            onEdit={openEditModal}
            onDelete={handleDelete}
            onToggleStatus={handleToggleStatus}
          />
        )}
        tableColumns={getQuotationTableColumns({
          onSharePdf: handleSharePdf,
          onEdit: openEditModal,
          onDelete: handleDelete,
        })}
        ListEmptyComponent={
          <EmptyState
            icon={<FileSpreadsheet size={28} color={C.caramelText} />}
            title={search ? 'No matching quotations' : 'No quotations yet'}
            message={
              search
                ? 'Try adjusting your search query.'
                : 'Create your first signed quotation PDF and save it directly to Cloudinary.'
            }
            actionLabel={search ? 'Clear Search' : 'Create Quotation'}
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

      <QuotationDetailModal
        quotation={detailQuotation}
        onClose={() => setDetailQuotation(null)}
        onSharePdf={handleSharePdf}
        onEdit={openEditModal}
        onDelete={handleDelete}
      />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
});
