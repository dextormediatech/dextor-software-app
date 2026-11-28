import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import InvoiceFormModal from '@/components/documentation/Invoice/InvoiceFormModal';

export default function InvoiceFormPage() {
  const { id } = useLocalSearchParams();
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));

  useEffect(() => {
    if (!id) {
      setEditingInvoice(null);
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await authFetch(ENDPOINTS.GET_INVOICES);
        const data = await res.json();
        if (active && data.success && Array.isArray(data.data)) {
          const found = data.data.find((inv) => inv._id === String(id));
          if (found) setEditingInvoice(found);
        }
      } catch {
        // fallback to empty
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={C.caramelDark} />
      </View>
    );
  }

  return (
    <InvoiceFormModal
      asScreen
      visible
      editingInvoice={editingInvoice}
      onClose={() => router.back()}
      onSaved={() => router.back()}
    />
  );
}
