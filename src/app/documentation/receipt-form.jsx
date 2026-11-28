import React from 'react';
import { router } from 'expo-router';
import ReceiptFormModal from '@/components/documentation/ReceiptFormModal';

export default function ReceiptFormPage() {
  return (
    <ReceiptFormModal
      asScreen
      visible
      onClose={() => router.back()}
      onSaved={() => router.back()}
    />
  );
}
