import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import ReceiptFormModal from '@/components/documentation/Receipt/ReceiptFormModal';

export default function ReceiptFormPage() {
  const { id } = useLocalSearchParams();
  const [editingReceipt, setEditingReceipt] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));

  useEffect(() => {
    if (!id) {
      setEditingReceipt(null);
      setLoading(false);
      return;
    }

    let active = true;
    (async () => {
      try {
        const res = await authFetch(ENDPOINTS.GET_RECEIPTS);
        const data = await res.json();
        if (active && data.success && Array.isArray(data.data)) {
          const found = data.data.find((r) => r._id === String(id));
          if (found) setEditingReceipt(found);
        }
      } catch {
        // silent fallback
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
    <ReceiptFormModal
      asScreen
      visible
      editingReceipt={editingReceipt}
      onClose={() => router.back()}
      onSaved={() => router.back()}
    />
  );
}
