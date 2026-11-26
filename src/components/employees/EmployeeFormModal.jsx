import React, { useMemo } from 'react';
import { User, Phone, AtSign, KeyRound } from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import FormModal from '@/components/ui/FormModal';
import { toast } from '@/components/ui/ToastProvider';

const DEPARTMENTS = ['Design', 'Development', 'Marketing', 'Operations', 'Finance', 'HR'];
const ROLES = ['staff', 'owner'];

export default function EmployeeFormModal({ visible, editingEmployee, onClose, onSaved }) {
  const isEdit = Boolean(editingEmployee);

  const initialValues = useMemo(
    () => ({
      name: editingEmployee?.name || '',
      phoneNumber: editingEmployee?.phoneNumber || '',
      department: editingEmployee?.department || 'Development',
      role: editingEmployee?.role || 'staff',
      username: editingEmployee?.username || '',
      password: '',
    }),
    [editingEmployee]
  );

  const fields = useMemo(
    () => [
      {
        name: 'name',
        label: 'Full Name',
        icon: <User size={15} color={C.textSub} />,
        placeholder: 'e.g. Maya Lin',
        autoCapitalize: 'words',
        required: true,
      },
      {
        name: 'phoneNumber',
        label: 'Phone Number',
        icon: <Phone size={15} color={C.textSub} />,
        placeholder: '10-digit mobile number',
        keyboardType: 'phone-pad',
        required: true,
      },
      {
        name: 'department',
        label: 'Department',
        type: 'chips',
        options: DEPARTMENTS,
      },
      {
        name: 'role',
        label: 'System Role',
        type: 'chips',
        options: ROLES,
        capitalize: true,
        required: true,
      },
      {
        name: 'username',
        label: 'Portal Username',
        icon: <AtSign size={15} color={C.textSub} />,
        placeholder: 'Unique ID or handle',
        required: true,
      },
      {
        name: 'password',
        label: isEdit ? 'Reset Password' : 'Initial Password',
        icon: <KeyRound size={15} color={C.textSub} />,
        placeholder: isEdit ? 'Leave empty to keep existing password' : 'Min. 6 characters',
        secureTextEntry: true,
        required: !isEdit,
        helperText: isEdit
          ? "Leave empty if password doesn't need to be changed."
          : undefined,
        validate: (val) => {
          const trimmed = val?.trim() || '';
          if (!isEdit && trimmed.length < 6) return 'Min 6 characters';
          if (isEdit && trimmed && trimmed.length < 6) {
            return 'Min 6 characters if changing password';
          }
          return null;
        },
      },
    ],
    [isEdit]
  );

  const handleSubmit = async (form) => {
    try {
      const payload = {
        name: form.name.trim(),
        phoneNumber: form.phoneNumber.trim(),
        department: form.department,
        role: form.role,
        username: form.username.trim(),
      };
      if (form.password.trim()) {
        payload.password = form.password.trim();
      }

      const url = isEdit
        ? ENDPOINTS.UPDATE_USER(editingEmployee._id)
        : ENDPOINTS.REGISTER;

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
          isEdit ? 'Updated' : 'Success',
          isEdit
            ? `${payload.name}'s profile has been updated.`
            : `${payload.name} has been added to Dextor Mediatech!`
        );
      } else {
        toast.error(
          isEdit ? 'Update Failed' : 'Registration Failed',
          data.message || 'Unable to save employee.'
        );
      }
    } catch {
      toast.error('Error', 'Connection issue. Please verify your server is reachable.');
    }
  };

  return (
    <FormModal
      visible={visible}
      title={isEdit ? 'Edit Member Profile' : 'Add Team Member'}
      subtitle={
        isEdit
          ? 'Update details, department, or reset access key'
          : 'Enrol an employee with department & credentials'
      }
      fields={fields}
      initialValues={initialValues}
      submitLabel={isEdit ? 'Save Changes' : 'Add to Team'}
      onClose={onClose}
      onSubmit={handleSubmit}
    />
  );
}
