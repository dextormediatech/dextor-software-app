import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  User,
  Phone,
  AtSign,
  KeyRound,
  Briefcase,
  IndianRupee,
  Check,
  Shield,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { NAV_PAGES, DEFAULT_STAFF_NAV } from '@/constants/rbac';
import { authFetch } from '@/utils/authFetch';
import FormField from '@/components/ui/FormField';
import { toast } from '@/components/ui/ToastProvider';

const DEPARTMENTS = ['Software Development', 'Digital Marketing'];
const ROLES = ['staff', 'owner'];
const SALARY_TYPES = [
  { key: 'fixed', label: 'Fixed Salary' },
  { key: 'project_based', label: 'Project Based' },
];

export default function EmployeeFormScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { employeeData } = useLocalSearchParams();

  const editingEmployee = useMemo(() => {
    if (!employeeData) return null;
    try {
      return JSON.parse(String(employeeData));
    } catch {
      return null;
    }
  }, [employeeData]);

  const isEdit = Boolean(editingEmployee?._id);

  const [name, setName] = useState(editingEmployee?.name || '');
  const [phoneNumber, setPhoneNumber] = useState(editingEmployee?.phoneNumber || '');
  const [department, setDepartment] = useState(
    editingEmployee?.department || 'Software Development'
  );
  const [designation, setDesignation] = useState(editingEmployee?.designation || '');
  const [role, setRole] = useState(editingEmployee?.role || 'staff');
  const [salaryType, setSalaryType] = useState(editingEmployee?.salaryType || 'fixed');
  const [salaryAmount, setSalaryAmount] = useState(
    editingEmployee?.salaryAmount !== undefined && editingEmployee?.salaryAmount !== null
      ? String(editingEmployee.salaryAmount)
      : ''
  );
  const [navJson, setNavJson] = useState(
    editingEmployee?.nav_json && typeof editingEmployee.nav_json === 'object'
      ? editingEmployee.nav_json
      : DEFAULT_STAFF_NAV
  );
  const [username, setUsername] = useState(editingEmployee?.username || '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!editingEmployee) return;
    setName(editingEmployee.name || '');
    setPhoneNumber(editingEmployee.phoneNumber || '');
    setDepartment(editingEmployee.department || 'Software Development');
    setDesignation(editingEmployee.designation || '');
    setRole(editingEmployee.role || 'staff');
    setSalaryType(editingEmployee.salaryType || 'fixed');
    setSalaryAmount(
      editingEmployee.salaryAmount !== undefined && editingEmployee.salaryAmount !== null
        ? String(editingEmployee.salaryAmount)
        : ''
    );
    setNavJson(
      editingEmployee.nav_json && typeof editingEmployee.nav_json === 'object'
        ? editingEmployee.nav_json
        : DEFAULT_STAFF_NAV
    );
    setUsername(editingEmployee.username || '');
    setPassword('');
    setErrors({});
  }, [editingEmployee]);

  const clearError = (key) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const isChildActive = (nav, page, childKey) => {
    if (!nav || typeof nav !== 'object') return false;
    if (nav[childKey] === true) return true;
    if (nav[childKey] === false) return false;
    const parentVal = nav[page.key];
    if (parentVal && typeof parentVal === 'object') {
      return Boolean(parentVal[childKey]);
    }
    const siblings = page.children || [];
    const hasExplicitChild = siblings.some((ch) => ch.key in nav);
    if (!hasExplicitChild) return Boolean(parentVal);
    return false;
  };

  const isMainActive = (nav, page) => {
    if (!nav || typeof nav !== 'object') return false;
    if (Array.isArray(page.children) && page.children.length > 0) {
      return page.children.some((ch) => isChildActive(nav, page, ch.key));
    }
    return Boolean(nav[page.key]);
  };

  const toggleMainPage = (page) => {
    setNavJson((prev) => {
      const current = prev && typeof prev === 'object' ? { ...prev } : {};
      const nextState = !isMainActive(current, page);

      if (page.children && page.children.length > 0) {
        current[page.key] = nextState;
        page.children.forEach((ch) => {
          current[ch.key] = nextState;
        });
      } else {
        current[page.key] = nextState;
      }
      return current;
    });
  };

  const toggleSubPage = (page, childKey) => {
    setNavJson((prev) => {
      const current = prev && typeof prev === 'object' ? { ...prev } : {};
      const nextChildVal = !isChildActive(current, page, childKey);

      // Materialize flat sibling keys if migrating from parent-only or nested object
      if (Array.isArray(page.children)) {
        page.children.forEach((ch) => {
          if (!(ch.key in current)) {
            current[ch.key] = isChildActive(current, page, ch.key);
          }
        });
      }

      current[childKey] = nextChildVal;
      current[page.key] = page.children.some((ch) => Boolean(current[ch.key]));
      return current;
    });
  };

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = 'Full name is required';
    if (!phoneNumber.trim()) next.phoneNumber = 'Phone number is required';
    if (salaryType === 'fixed' && salaryAmount.trim()) {
      const num = Number(salaryAmount);
      if (!Number.isFinite(num) || num < 0) {
        next.salaryAmount = 'Enter a valid non-negative salary amount';
      }
    }
    if (!username.trim()) next.username = 'Username is required';
    if (!isEdit && password.trim().length < 6) {
      next.password = 'Password must be at least 6 characters';
    } else if (isEdit && password.trim().length > 0 && password.trim().length < 6) {
      next.password = 'Password must be at least 6 characters';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    const payload = {
      name: name.trim(),
      phoneNumber: phoneNumber.trim(),
      department,
      designation: designation.trim(),
      role,
      salaryType,
      salaryAmount: salaryType === 'fixed' ? Math.max(0, Number(salaryAmount) || 0) : 0,
      nav_json: role === 'owner' ? {} : navJson,
      username: username.trim(),
    };
    if (password.trim()) {
      payload.password = password.trim();
    }

    try {
      setSubmitting(true);
      const url = isEdit
        ? ENDPOINTS.UPDATE_USER(editingEmployee._id)
        : ENDPOINTS.REGISTER;
      const res = await authFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        toast.error('Operation Failed', data.message || 'Could not save team member.');
        return;
      }

      toast.success(
        isEdit ? 'Member Updated' : 'Member Added',
        `${payload.name} has been ${isEdit ? 'updated' : 'enrolled'}.`
      );
      router.back();
    } catch {
      toast.error('Network Error', 'Unable to connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <ArrowLeft size={20} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>
            {isEdit ? 'Edit Team Member' : 'Add Team Member'}
          </Text>
          <Text style={s.headerSub}>
            {isEdit ? `Updating @${editingEmployee.username}` : 'Enroll a new staff or owner'}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.card}>
            <Text style={s.sectionTitle}>Profile & Role</Text>

            <FormField
              label="Full Name"
              required
              icon={<User size={15} color={C.textSub} />}
              placeholder="e.g. Maya Lin"
              autoCapitalize="words"
              value={name}
              onChangeText={(v) => {
                setName(v);
                clearError('name');
              }}
              error={errors.name}
            />

            <FormField
              label="Phone Number"
              required
              icon={<Phone size={15} color={C.textSub} />}
              placeholder="10-digit mobile number"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={(v) => {
                setPhoneNumber(v);
                clearError('phoneNumber');
              }}
              error={errors.phoneNumber}
            />

            <View style={s.fieldWrap}>
              <Text style={s.label}>Department</Text>
              <View style={s.chipRow}>
                {DEPARTMENTS.map((dept) => {
                  const active = department === dept;
                  return (
                    <TouchableOpacity
                      key={dept}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => setDepartment(dept)}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.chipText, active && s.chipTextActive]}>{dept}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <FormField
              label="Designation"
              icon={<Briefcase size={15} color={C.textSub} />}
              placeholder="e.g. Senior Developer, Social Media Manager"
              autoCapitalize="words"
              value={designation}
              onChangeText={setDesignation}
            />

            <View style={s.fieldWrap}>
              <Text style={s.label}>
                System Role <Text style={{ color: C.danger }}>*</Text>
              </Text>
              <View style={s.chipRow}>
                {ROLES.map((r) => {
                  const active = role === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => setRole(r)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          s.chipText,
                          active && s.chipTextActive,
                          { textTransform: 'capitalize' },
                        ]}
                      >
                        {r}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={s.card}>
            <Text style={s.sectionTitle}>Compensation</Text>

            <View style={s.fieldWrap}>
              <Text style={s.label}>Salary Type</Text>
              <View style={s.chipRow}>
                {SALARY_TYPES.map((st) => {
                  const active = salaryType === st.key;
                  return (
                    <TouchableOpacity
                      key={st.key}
                      style={[s.chip, active && s.chipActive]}
                      onPress={() => setSalaryType(st.key)}
                      activeOpacity={0.8}
                    >
                      <Text style={[s.chipText, active && s.chipTextActive]}>
                        {st.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {salaryType === 'fixed' ? (
              <FormField
                label="Monthly Fixed Salary (₹)"
                icon={<IndianRupee size={15} color={C.textSub} />}
                placeholder="e.g. 35000"
                keyboardType="numeric"
                value={salaryAmount}
                onChangeText={(v) => {
                  setSalaryAmount(v);
                  clearError('salaryAmount');
                }}
                error={errors.salaryAmount}
              />
            ) : (
              <View style={s.infoBox}>
                <Text style={s.infoText}>
                  Project-based staff payout is configured per assigned project in the
                  Projects section.
                </Text>
              </View>
            )}
          </View>

          {role !== 'owner' && (
            <View style={s.card}>
              <View style={s.sectionHeaderRow}>
                <Shield size={16} color={C.caramelText} />
                <Text style={[s.sectionTitle, { marginBottom: 0 }]}>
                  Page Access Permissions
                </Text>
              </View>
              <Text style={s.helperText}>
                Select which pages and sub-pages this employee can access.
              </Text>

              <View style={s.permList}>
                {NAV_PAGES.map((page) => {
                  const isMainChecked = isMainActive(navJson, page);
                  const hasChildren = Array.isArray(page.children) && page.children.length > 0;

                  return (
                    <View key={page.key} style={s.permGroup}>
                      <TouchableOpacity
                        style={[s.permRow, isMainChecked && s.permRowActive]}
                        onPress={() => toggleMainPage(page)}
                        activeOpacity={0.8}
                      >
                        <View style={[s.checkbox, isMainChecked && s.checkboxActive]}>
                          {isMainChecked && <Check size={12} color="#FFF" />}
                        </View>
                        <Text
                          style={[
                            s.permLabel,
                            isMainChecked && s.permLabelActive,
                          ]}
                        >
                          {page.label}
                        </Text>
                      </TouchableOpacity>

                      {hasChildren && (
                        <View style={s.subPermWrap}>
                          {page.children.map((ch) => {
                            const isChildChecked = isChildActive(navJson, page, ch.key);
                            return (
                              <TouchableOpacity
                                key={ch.key}
                                style={[
                                  s.subChip,
                                  isChildChecked && s.subChipActive,
                                ]}
                                onPress={() => toggleSubPage(page, ch.key)}
                                activeOpacity={0.8}
                              >
                                <Text
                                  style={[
                                    s.subChipText,
                                    isChildChecked && s.subChipTextActive,
                                  ]}
                                >
                                  {ch.label}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <View style={s.card}>
            <Text style={s.sectionTitle}>Portal Credentials</Text>

            <FormField
              label="Portal Username"
              required
              icon={<AtSign size={15} color={C.textSub} />}
              placeholder="Unique ID or handle"
              autoCapitalize="none"
              value={username}
              onChangeText={(v) => {
                setUsername(v);
                clearError('username');
              }}
              error={errors.username}
            />

            <FormField
              label={isEdit ? 'Reset Password' : 'Initial Password'}
              required={!isEdit}
              icon={<KeyRound size={15} color={C.textSub} />}
              placeholder={
                isEdit ? 'Leave empty to keep existing password' : 'Min. 6 characters'
              }
              secureTextEntry
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                clearError('password');
              }}
              error={errors.password}
            />
          </View>
        </ScrollView>

        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <TouchableOpacity
            style={s.cancelBtn}
            onPress={() => router.back()}
            disabled={submitting}
          >
            <Text style={s.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text style={s.submitText}>
                {isEdit ? 'Save Changes' : 'Create Member'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: 'Outfit-Bold', fontSize: 18, color: C.text },
  headerSub: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub, marginTop: 1 },
  scrollContent: { padding: 18, gap: 14 },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  sectionTitle: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 15,
    color: C.text,
    marginBottom: 12,
  },
  fieldWrap: { marginBottom: 14 },
  label: {
    fontFamily: 'Outfit-Medium',
    fontSize: 13,
    color: C.text,
    marginBottom: 8,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  chipActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  chipText: { fontFamily: 'Outfit-Medium', fontSize: 13, color: C.textSub },
  chipTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  infoBox: {
    backgroundColor: C.caramelBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
  },
  infoText: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.caramelText, lineHeight: 18 },
  helperText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.textSub,
    marginBottom: 12,
  },
  permList: { gap: 10 },
  permGroup: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bg,
    overflow: 'hidden',
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  permRowActive: { backgroundColor: C.caramelBg },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: { backgroundColor: C.caramel, borderColor: C.caramel },
  permLabel: { fontFamily: 'Outfit-Medium', fontSize: 13.5, color: C.textSub },
  permLabelActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  subPermWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.card,
  },
  subChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.bg,
  },
  subChipActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  subChipText: { fontFamily: 'Outfit-Medium', fontSize: 12, color: C.textSub },
  subChipTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 18,
    paddingTop: 12,
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  cancelText: { fontFamily: 'Outfit-SemiBold', fontSize: 14, color: C.textSub },
  submitBtn: {
    flex: 2,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: C.caramel,
    alignItems: 'center',
  },
  submitText: { fontFamily: 'Outfit-SemiBold', fontSize: 14, color: '#FFF' },
});
