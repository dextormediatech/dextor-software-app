import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import {
  ArrowLeft,
  Pencil,
  Phone,
  Briefcase,
  Building2,
  FolderKanban,
  IndianRupee,
  ChevronRight,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { toast } from '@/components/ui/ToastProvider';

const STATUS_STYLES = {
  'In process': { bg: '#DBEAFE', text: '#1D4ED8' },
  'On hold': { bg: '#FEF3C7', text: '#B45309' },
  Completed: { bg: '#DCFCE7', text: '#15803D' },
};

export default function EmployeeDetailScreen() {
  const { id } = useLocalSearchParams();
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [summary, setSummary] = useState({
    totalProjects: 0,
    sumStaffAmount: 0,
    totalPayout: 0,
    avgPerProjectPayout: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    try {
      const res = await authFetch(ENDPOINTS.GET_USER_DETAILS(String(id)));
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setUser(json.data.user);
        setProjects(Array.isArray(json.data.projects) ? json.data.projects : []);
        if (json.data.summary) setSummary(json.data.summary);
      } else {
        toast.error('Load Failed', json.message || 'Could not load employee details.');
      }
    } catch {
      toast.error('Connection Issue', 'Unable to fetch employee details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadDetails();
    }, [loadDetails])
  );

  const isProjectBased = user?.salaryType === 'project_based';

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={s.backBtn}>
          <ArrowLeft size={20} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>
            {user?.name || 'Employee Details'}
          </Text>
          <Text style={s.headerSub} numberOfLines={1}>
            {user ? `@${user.username} • ${user.role}` : 'Team Member Profile'}
          </Text>
        </View>
        {user && (
          <TouchableOpacity
            style={s.editBtn}
            onPress={() =>
              router.push({
                pathname: '/employees/employee-form',
                params: { employeeData: JSON.stringify(user) },
              })
            }
          >
            <Pencil size={14} color={C.caramelText} />
            <Text style={s.editBtnText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.caramel} />
        </View>
      ) : !user ? (
        <View style={s.center}>
          <Text style={s.emptyText}>Employee not found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Profile Card */}
          <View style={s.card}>
            <View style={s.profileTop}>
              <View style={s.avatar}>
                <Text style={s.avatarText}>
                  {(user.name || 'EM').slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.profileName}>{user.name}</Text>
                <Text style={s.profileUser}>@{user.username}</Text>
                <View style={s.badgeRow}>
                  <View style={s.pill}>
                    <Text style={[s.pillText, { textTransform: 'capitalize' }]}>
                      {user.role}
                    </Text>
                  </View>
                  <View
                    style={[
                      s.pill,
                      { backgroundColor: isProjectBased ? '#DBEAFE' : C.caramelBg },
                    ]}
                  >
                    <Text
                      style={[
                        s.pillText,
                        { color: isProjectBased ? '#1D4ED8' : C.caramelText },
                      ]}
                    >
                      {isProjectBased ? 'Project Based Salary' : 'Fixed Salary'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={s.metaList}>
              {user.designation ? (
                <View style={s.metaRow}>
                  <Briefcase size={14} color={C.textSub} />
                  <Text style={s.metaText}>Designation: {user.designation}</Text>
                </View>
              ) : null}
              {user.department ? (
                <View style={s.metaRow}>
                  <Building2 size={14} color={C.textSub} />
                  <Text style={s.metaText}>Department: {user.department}</Text>
                </View>
              ) : null}
              {user.phoneNumber ? (
                <View style={s.metaRow}>
                  <Phone size={14} color={C.textSub} />
                  <Text style={s.metaText}>{user.phoneNumber}</Text>
                </View>
              ) : null}
            </View>
          </View>

          {/* Payout & Assignment KPIs */}
          <View style={s.kpiGrid}>
            <View style={s.kpiCard}>
              <Text style={s.kpiLabel}>ASSIGNED PROJECTS</Text>
              <Text style={s.kpiVal}>{summary.totalProjects}</Text>
              <Text style={s.kpiSub}>Total projects</Text>
            </View>

            <View style={s.kpiCard}>
              <Text style={s.kpiLabel}>
                {isProjectBased ? 'AVG PER PROJECT' : 'FIXED SALARY'}
              </Text>
              <Text style={s.kpiVal} numberOfLines={1} adjustsFontSizeToFit>
                ₹
                {(isProjectBased
                  ? summary.avgPerProjectPayout
                  : Number(user.salaryAmount || 0)
                ).toLocaleString('en-IN')}
              </Text>
              <Text style={s.kpiSub}>
                {isProjectBased ? 'Per project avg' : 'Monthly fixed'}
              </Text>
            </View>
          </View>

          <View style={s.totalPayoutCard}>
            <View>
              <Text style={s.totalPayoutLabel}>
                {isProjectBased ? 'TOTAL PROJECT PAYOUT' : 'TOTAL COMPENSATION'}
              </Text>
              <Text style={s.totalPayoutSub}>
                {isProjectBased
                  ? `Across ${summary.totalProjects} assigned ${
                      summary.totalProjects === 1 ? 'project' : 'projects'
                    }`
                  : 'Fixed monthly salary'}
              </Text>
            </View>
            <View style={s.totalPayoutRight}>
              <IndianRupee size={20} color="#15803D" strokeWidth={2.5} />
              <Text style={s.totalPayoutVal}>
                {Number(summary.totalPayout || 0).toLocaleString('en-IN')}
              </Text>
            </View>
          </View>

          {/* Assigned Projects Breakdown */}
          <View style={s.card}>
            <View style={s.sectionHeader}>
              <FolderKanban size={16} color={C.caramelText} />
              <Text style={s.sectionTitle}>
                Assigned Projects ({projects.length})
              </Text>
            </View>

            {projects.length === 0 ? (
              <Text style={s.emptyProjects}>No projects assigned yet.</Text>
            ) : (
              <View style={{ gap: 10 }}>
                {projects.map((p) => {
                  const stStyle = STATUS_STYLES[p.status] || STATUS_STYLES['In process'];
                  const orgName =
                    p.organizationName || p.clientDetails?.organizationName || 'Client';
                  return (
                    <TouchableOpacity
                      key={p._id}
                      style={s.projectItem}
                      onPress={() =>
                        router.push({
                          pathname: '/projects/project-detail',
                          params: { id: p._id },
                        })
                      }
                      activeOpacity={0.8}
                    >
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={s.projTitle} numberOfLines={1}>
                          {p.projectTitle}
                        </Text>
                        <Text style={s.projOrg} numberOfLines={1}>
                          {orgName} • {Number(p.completionPercentage) || 0}% complete
                        </Text>
                        <View style={s.projBottomRow}>
                          <View style={[s.statusBadge, { backgroundColor: stStyle.bg }]}>
                            <Text style={[s.statusText, { color: stStyle.text }]}>
                              {p.status}
                            </Text>
                          </View>
                          <Text style={s.projPayout}>
                            Payout: ₹{Number(p.staffAmount || 0).toLocaleString('en-IN')}
                          </Text>
                        </View>
                      </View>
                      <ChevronRight size={16} color={C.textMuted} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontFamily: 'Outfit-Bold', fontSize: 18, color: C.text },
  headerSub: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramel,
  },
  editBtnText: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.caramelText },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: 'Outfit-Medium', fontSize: 14, color: C.textSub },
  scrollContent: { padding: 18, gap: 14 },
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
  },
  profileTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: 'Outfit-Bold', fontSize: 18, color: C.caramelText },
  profileName: { fontFamily: 'Outfit-Bold', fontSize: 17, color: C.text },
  profileUser: { fontFamily: 'Outfit-Regular', fontSize: 13, color: C.textSub, marginBottom: 6 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  pillText: { fontFamily: 'Outfit-SemiBold', fontSize: 11, color: C.textSub },
  metaList: { gap: 7, borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaText: { fontFamily: 'Outfit-Regular', fontSize: 13, color: C.text },
  kpiGrid: { flexDirection: 'row', gap: 12 },
  kpiCard: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
  },
  kpiLabel: { fontFamily: 'Outfit-Bold', fontSize: 10.5, color: C.textSub, letterSpacing: 0.4 },
  kpiVal: { fontFamily: 'Outfit-Bold', fontSize: 22, color: C.text, marginTop: 4 },
  kpiSub: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textMuted, marginTop: 2 },
  totalPayoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#DCFCE7',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#86EFAC',
    padding: 16,
  },
  totalPayoutLabel: { fontFamily: 'Outfit-Bold', fontSize: 11.5, color: '#15803D' },
  totalPayoutSub: { fontFamily: 'Outfit-Regular', fontSize: 12, color: '#166534', marginTop: 2 },
  totalPayoutRight: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  totalPayoutVal: { fontFamily: 'Outfit-Bold', fontSize: 22, color: '#15803D' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 15, color: C.text },
  emptyProjects: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
    color: C.textSub,
    textAlign: 'center',
    paddingVertical: 14,
  },
  projectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    gap: 10,
  },
  projTitle: { fontFamily: 'Outfit-Bold', fontSize: 14, color: C.text },
  projOrg: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub },
  projBottomRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  statusText: { fontFamily: 'Outfit-SemiBold', fontSize: 11 },
  projPayout: { fontFamily: 'Outfit-SemiBold', fontSize: 12.5, color: C.caramelText },
});
