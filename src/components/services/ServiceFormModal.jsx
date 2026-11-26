import React, { useMemo } from 'react';
import { HandHelping, Layers, FileText } from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import FormModal from '@/components/ui/FormModal';
import { toast } from '@/components/ui/ToastProvider';

const DEPARTMENTS = [
  'Marketing',
  'Development',
  'Design',
  'AI & Automation',
  'Operations',
  'Finance',
];

export default function ServiceFormModal({ visible, editingService, onClose, onSaved }) {
  const isEdit = Boolean(editingService);

  const initialValues = useMemo(
    () => ({
      name: editingService?.name || '',
      department: editingService?.department || 'Marketing',
      terms: editingService?.terms || '',
    }),
    [editingService]
  );

  const fields = useMemo(
    () => [
      {
        name: 'name',
        label: 'Service Name',
        icon: <HandHelping size={15} color={C.textSub} />,
        placeholder: 'e.g. Performance Marketing',
        autoCapitalize: 'words',
        required: true,
      },
      {
        name: 'department',
        label: 'Department',
        type: 'chips',
        options: DEPARTMENTS,
        required: true,
      },
      {
        name: 'department',
        label: 'Custom / Selected Department',
        icon: <Layers size={14} color={C.textMuted} />,
        placeholder: 'e.g. Growth, Media Production',
        autoCapitalize: 'words',
      },
      {
        name: 'terms',
        label: 'Terms & Conditions',
        icon: <FileText size={15} color={C.textSub} />,
        placeholder: 'Describe deliverables, billing terms, revisions, SLA…',
        autoCapitalize: 'sentences',
        multiline: true,
        numberOfLines: 4,
        required: true,
      },
    ],
    []
  );

  const handleSubmit = async (form) => {
    try {
      const payload = {
        name: form.name.trim(),
        department: form.department.trim(),
        terms: form.terms.trim(),
      };

      const url = isEdit
        ? ENDPOINTS.UPDATE_SERVICE(editingService._id)
        : ENDPOINTS.ADD_SERVICE;

      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        onClose();
        onSaved();
        toast.success(
          isEdit ? 'Updated' : 'Service Created',
          isEdit
            ? `${payload.name} has been updated.`
            : `${payload.name} is now available in your service catalog.`
        );
      } else {
        toast.error(
          isEdit ? 'Update Failed' : 'Creation Failed',
          data.message || 'Unable to save service.'
        );
      }
    } catch {
      toast.error('Connection Error', 'Could not reach server. Please try again.');
    }
  };

  return (
    <FormModal
      visible={visible}
      title={isEdit ? 'Edit Service' : 'Add New Service'}
      subtitle={
        isEdit
          ? 'Update service title, department, or standard terms'
          : 'Define an agency service offering and its standard terms'
      }
      fields={fields}
      initialValues={initialValues}
      submitLabel={isEdit ? 'Save Service Changes' : 'Create Service'}
      onClose={onClose}
      onSubmit={handleSubmit}
    />
  );
}
