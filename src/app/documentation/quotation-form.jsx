import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import QuotationFormModal from '@/components/documentation/Quotation/QuotationFormModal';

export default function QuotationFormPage() {
  const { id } = useLocalSearchParams();
  const [editingQuotation, setEditingQuotation] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));

  useEffect(() => {
    if (!id) {
      setEditingQuotation(null);
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await authFetch(ENDPOINTS.GET_QUOTATIONS);
        const data = await res.json();
        if (active && data.success && Array.isArray(data.data)) {
          const found = data.data.find((q) => q._id === String(id));
          if (found) setEditingQuotation(found);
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
    <QuotationFormModal
      asScreen
      visible
      editingQuotation={editingQuotation}
      onClose={() => router.back()}
      onSaved={() => router.back()}
    />
  );
}
