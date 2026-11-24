import React, { useMemo } from 'react';
import { Alert } from 'react-native';
import {
  Building2,
  User,
  Phone,
  Mail,
  Briefcase,
  IndianRupee,
  Calendar,
  Repeat,
  Sparkles,
} from 'lucide-react-native';

import { C, getTodayIso } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import FormModal from '@/components/ui/FormModal';

const ORG_TYPES = ['Startup', 'Enterprise', 'E-Commerce', 'Healthcare', 'SaaS', 'Real Estate', 'Education'];
const SERVICES = [
  'Digital Marketing',
  'Software Development',
  'Performance Marketing',
  'AI Automation',
  'Brand Identity',
];
const FREQUENCIES = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ClientFormModal({ visible, editingClient, onClose, onSaved }) {
  const isEdit = Boolean(editingClient);

  const initialValues = useMemo(() => {
    if (!editingClient) {
      return {
        organizationName: '',
        organizationType: 'Startup',
        clientName: '',
        clientPhone: '',
        clientEmail: '',
        clientLogo: '',
        clientService: 'Digital Marketing',
        projectAmount: '',
        isRecurringService: false,
        recurring_frequency: 'Monthly',
        onboardingDate: getTodayIso(),
        isActive: true,
      };
    }

    return {
      organizationName: editingClient.organizationName || '',
      organizationType: editingClient.organizationType || 'Startup',
      clientName: editingClient.clientName || '',
      clientPhone: editingClient.clientPhone || '',
      clientEmail: editingClient.clientEmail || '',
      clientLogo: editingClient.clientLogo || '',
      clientService: editingClient.clientService || 'Digital Marketing',
      projectAmount:
        editingClient.projectAmount !== undefined && editingClient.projectAmount !== null
          ? String(editingClient.projectAmount)
          : '',
      isRecurringService: Boolean(editingClient.isRecurringService),
      recurring_frequency:
        editingClient.recurring_frequency === 'Quaterly'
          ? 'Quarterly'
          : editingClient.recurring_frequency || 'Monthly',
      onboardingDate: editingClient.onboardingDate
        ? new Date(editingClient.onboardingDate).toISOString().split('T')[0]
        : getTodayIso(),
      isActive: editingClient.isActive !== false,
    };
  }, [editingClient]);

  const fields = useMemo(
    () => [
      {
        name: 'clientLogo',
        label: 'Client Logo',
        type: 'image',
        uploadLabel: 'Upload Logo',
        changeLabel: 'Change Logo',
        helperText: 'Upload brand mark or company logo.',
      },
      {
        name: 'organizationName',
        label: 'Organization Name',
        icon: <Building2 size={15} color={C.textSub} />,
        placeholder: 'e.g. Lumina Health',
        autoCapitalize: 'words',
        required: true,
      },
      {
        name: 'organizationType',
        label: 'Organization Type',
        type: 'chips',
        options: ORG_TYPES,
        required: true,
      },
      {
        name: 'organizationType',
        label: 'Custom / Selected Type',
        icon: <Building2 size={14} color={C.textMuted} />,
        placeholder: 'e.g. Healthcare, FinTech',
        autoCapitalize: 'words',
      },
      {
        name: 'clientName',
        label: 'Client Contact Name',
        icon: <User size={15} color={C.textSub} />,
        placeholder: 'e.g. Aarav Mehta',
        autoCapitalize: 'words',
        required: true,
      },
      {
        name: 'clientPhone',
        label: 'Client Phone',
        icon: <Phone size={15} color={C.textSub} />,
        placeholder: '10-digit mobile number',
        keyboardType: 'phone-pad',
        required: true,
      },
      {
        name: 'clientEmail',
        label: 'Client Email',
        icon: <Mail size={15} color={C.textSub} />,
        placeholder: 'client@company.com (optional)',
        keyboardType: 'email-address',
        helperText: isEdit
          ? undefined
          : 'If provided, Dextor MediaTech sends an automated Welcome Mail.',
        validate: (val) =>
          val?.trim() && !EMAIL_REGEX.test(val.trim()) ? 'Enter a valid email address' : null,
      },
      {
        name: 'clientService',
        label: 'Primary Service',
        type: 'chips',
        options: SERVICES,
        required: true,
      },
      {
        name: 'clientService',
        label: 'Service Scope',
        icon: <Briefcase size={15} color={C.textSub} />,
        placeholder: 'e.g. Digital Marketing & SEO',
        autoCapitalize: 'words',
      },
      {
        name: 'projectAmount',
        label: 'Project / Retainer Amount (INR)',
        icon: <IndianRupee size={15} color={C.textSub} />,
        placeholder: 'e.g. 45000 (optional)',
        keyboardType: 'numeric',
        validate: (val) =>
          val?.trim() && Number.isNaN(Number(val)) ? 'Enter a valid numeric amount' : null,
      },
      {
        name: 'onboardingDate',
        label: 'Onboarding Date',
        type: 'date',
        required: true,
      },
      {
        name: 'isRecurringService',
        label: 'Recurring Retainer',
        type: 'switch',
        icon: <Repeat size={14} color={C.caramelText} />,
        subtitle: 'Enable for ongoing monthly, quarterly, or annual billing',
      },
      {
        name: 'recurring_frequency',
        label: 'Billing Frequency',
        type: 'chips',
        options: FREQUENCIES,
        visibleWhen: (form) => Boolean(form.isRecurringService),
      },
      {
        name: 'isActive',
        label: 'Active Client Status',
        type: 'switch',
        icon: <Sparkles size={14} color={C.emerald} />,
        subtitle: 'Mark whether this engagement is currently active',
        activeColor: C.emerald,
        trackColor: C.emeraldBorder,
      },
    ],
    [isEdit]
  );

  const handleSubmit = async (form) => {
    try {
      const payload = {
        organizationName: form.organizationName.trim(),
        organizationType: form.organizationType.trim(),
        clientName: form.clientName.trim(),
        clientPhone: form.clientPhone.trim(),
        clientEmail: form.clientEmail.trim() || undefined,
        clientLogo: form.clientLogo || (isEdit ? '' : undefined),
        clientService: form.clientService.trim(),
        projectAmount: form.projectAmount.trim() ? Number(form.projectAmount) : undefined,
        isRecurringService: form.isRecurringService,
        recurring_frequency: form.isRecurringService ? form.recurring_frequency : undefined,
        onboardingDate: form.onboardingDate.trim(),
        isActive: form.isActive,
      };

      const url = isEdit
        ? ENDPOINTS.UPDATE_CLIENT(editingClient._id)
        : ENDPOINTS.ONBOARD_CLIENT;

      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        onClose();
        onSaved();

        if (isEdit) {
          Alert.alert('Updated', `${payload.organizationName} has been updated.`);
        } else {
          const emailNote = payload.clientEmail
            ? data.welcomeEmailSent
              ? `\n\nA Welcome Mail has been sent to ${payload.clientEmail}.`
              : `\n\nNote: Welcome email could not be sent (check SMTP settings on server).`
            : '';
          Alert.alert(
            'Client Onboarded',
            `${payload.organizationName} is now part of Dextor MediaTech!${emailNote}`
          );
        }
      } else {
        Alert.alert(
          isEdit ? 'Update Failed' : 'Onboarding Failed',
          data.message || 'Unable to save client details.'
        );
      }
    } catch {
      Alert.alert('Connection Error', 'Could not reach server. Please try again.');
    }
  };

  return (
    <FormModal
      visible={visible}
      title={isEdit ? 'Edit Client Details' : 'Onboard New Client'}
      subtitle={
        isEdit
          ? 'Update organization profile, service, or retainer status'
          : 'Add partner details — a Welcome Mail is sent if email is provided'
      }
      fields={fields}
      initialValues={initialValues}
      submitLabel={isEdit ? 'Save Client Changes' : 'Onboard Client'}
      onClose={onClose}
      onSubmit={handleSubmit}
    />
  );
}
