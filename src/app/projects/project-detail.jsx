import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  PanResponder,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { getUser } from '@/utils/storage';
import {
  ArrowLeft,
  Pencil,
  Building2,
  User,
  Phone,
  Mail,
  Briefcase,
  Clock,
  IndianRupee,
  CheckCircle2,
  Sliders,
} from 'lucide-react-native';

import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { invalidateCache } from '@/utils/cache';
import { toast } from '@/components/ui/ToastProvider';

const STATUS_STYLES = {
  'In process': { bg: '#DBEAFE', text: '#1D4ED8' },
  'On hold': { bg: '#FEF3C7', text: '#B45309' },
  Completed: { bg: '#DCFCE7', text: '#15803D' },
};

const PAYMENT_STYLES = {
  Unpaid: { bg: '#FEE2E2', text: '#B91C1C' },
  Partial: { bg: '#FEF3C7', text: '#B45309' },
  Paid: { bg: '#DCFCE7', text: '#15803D' },
};

const QUICK_STEPS = [0, 25, 50, 75, 100];

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams();
  const [project, setProject] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingPct, setSavingPct] = useState(false);
  const [completionPct, setCompletionPct] = useState(0);
  const [payoutInfo, setPayoutInfo] = useState(null);

  const trackWidthRef = useRef(0);
  const trackXRef = useRef(0);
  const trackViewRef = useRef(null);

  const loadProject = useCallback(async () => {
    if (!id) return;
    try {
      const [user, res, payoutRes] = await Promise.all([
        getUser(),
        authFetch(ENDPOINTS.GET_PROJECT_BY_ID(String(id))),
        authFetch(`${ENDPOINTS.GET_PAYOUTS}?projectId=${encodeURIComponent(String(id))}`).catch(() => null),
      ]);
      if (user) {
        setCurrentUser(user);
      }
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setProject(data.data);
        setCompletionPct(Number(data.data.completionPercentage) || 0);
      } else {
        toast.error('Load Failed', data.message || 'Could not load project.');
      }
      if (payoutRes && payoutRes.ok) {
        const payData = await payoutRes.json();
        if (payData.success && Array.isArray(payData.data) && payData.data.length > 0) {
          setPayoutInfo(payData.data[0]);
        } else {
          setPayoutInfo(null);
        }
      }
    } catch {
      toast.error('Connection Issue', 'Unable to load project details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadProject();
    }, [loadProject])
  );

  const updatePctFromPageX = (pageX) => {
    const width = trackWidthRef.current;
    if (!width) return;
    const relX = pageX - trackXRef.current;
    const clamped = Math.max(0, Math.min(1, relX / width));
    setCompletionPct(Math.round(clamped * 100));
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        if (trackViewRef.current) {
          trackViewRef.current.measureInWindow((x, _y, w) => {
            if (w > 0) {
              trackXRef.current = x;
              trackWidthRef.current = w;
            }
            updatePctFromPageX(evt.nativeEvent.pageX);
          });
        } else {
          updatePctFromPageX(evt.nativeEvent.pageX);
        }
      },
      onPanResponderMove: (evt) => {
        updatePctFromPageX(evt.nativeEvent.pageX);
      },
    })
  ).current;

  const handleSaveCompletion = async () => {
    if (!project?._id) return;
    try {
      setSavingPct(true);
      const res = await authFetch(ENDPOINTS.UPDATE_PROJECT_COMPLETION(project._id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completionPercentage: completionPct }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error('Save Failed', data.message || 'Could not update completion.');
        return;
      }
      setProject(data.data);
      await invalidateCache('projects');
      toast.success('Progress Saved', `Project marked ${completionPct}% complete.`);
    } catch {
      toast.error('Network Error', 'Unable to save progress.');
    } finally {
      setSavingPct(false);
    }
  };

  const isStaff = currentUser?.role === 'staff';
  const isProjectBasedStaff =
    isStaff &&
    (currentUser?.salaryType === 'project_based' ||
      project?.assignedUserDetails?.salaryType === 'project_based');
  const orgName =
    project?.organizationName || project?.clientDetails?.organizationName || 'Organization';
  const stStyle = STATUS_STYLES[project?.status] || STATUS_STYLES['In process'];
  const payStyle = PAYMENT_STYLES[project?.paymentStatus] || PAYMENT_STYLES.Unpaid;
  const dirty = project && completionPct !== (Number(project.completionPercentage) || 0);

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={s.backBtn}>
          <ArrowLeft size={20} color={C.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle} numberOfLines={1}>
            Project Details
          </Text>
          <Text style={s.headerSub} numberOfLines={1}>
            {orgName}
          </Text>
        </View>
        {!isStaff && project && (
          <TouchableOpacity
            style={s.editBtn}
            onPress={() =>
              router.push({
                pathname: '/projects/project-form',
                params: { id: project._id },
              })
            }
          >
            <Pencil size={15} color={C.caramelText} />
            <Text style={s.editBtnText}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <View style={s.center}>
          <ActivityIndicator size="large" color={C.caramel} />
        </View>
      ) : !project ? (
        <View style={s.center}>
          <Text style={s.emptyText}>Project not found.</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Overview Card */}
          <View style={s.card}>
            <View style={s.topRow}>
              {project.organizationLogo ? (
                <Image source={{ uri: project.organizationLogo }} style={s.orgLogo} />
              ) : (
                <View style={s.orgLogoPlaceholder}>
                  <Building2 size={20} color={C.caramelText} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={s.projectTitle}>{project.projectTitle}</Text>
                <Text style={s.orgSub}>
                  {orgName}
                  {project.organizationType ? ` • ${project.organizationType}` : ''}
                </Text>
              </View>
              <View style={[s.badge, { backgroundColor: stStyle.bg }]}>
                <Text style={[s.badgeText, { color: stStyle.text }]}>{project.status}</Text>
              </View>
            </View>

            {project.projectDescription ? (
              <Text style={s.descText}>{project.projectDescription}</Text>
            ) : null}

            <View style={s.chipsRow}>
              <View style={s.infoChip}>
                <Briefcase size={12} color={C.caramelText} />
                <Text style={s.infoChipText}>{project.service}</Text>
              </View>
              <View style={s.infoChip}>
                <Clock size={12} color={C.textSub} />
                <Text style={s.infoChipText}>{project.timeline}</Text>
              </View>
            </View>
          </View>

          {/* Completion Slider Card */}
          <View style={s.card}>
            <View style={s.sliderHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Sliders size={16} color={C.caramelText} />
                <Text style={s.sectionTitle}>Project Completion</Text>
              </View>
              <Text style={s.pctValue}>{completionPct}%</Text>
            </View>

            <View
              ref={trackViewRef}
              onLayout={(e) => {
                trackWidthRef.current = e.nativeEvent.layout.width;
                trackViewRef.current?.measureInWindow((x) => {
                  trackXRef.current = x;
                });
              }}
              style={s.sliderTouchArea}
              {...panResponder.panHandlers}
            >
              <View style={s.sliderTrack}>
                <View style={[s.sliderFill, { width: `${completionPct}%` }]} />
              </View>
              <View
                style={[
                  s.sliderThumb,
                  { left: `${completionPct}%`, marginLeft: -12 },
                ]}
              />
            </View>

            <View style={s.quickRow}>
              {QUICK_STEPS.map((step) => {
                const active = completionPct === step;
                return (
                  <TouchableOpacity
                    key={step}
                    style={[s.quickChip, active && s.quickChipActive]}
                    onPress={() => setCompletionPct(step)}
                    activeOpacity={0.8}
                  >
                    <Text style={[s.quickChipText, active && s.quickChipTextActive]}>
                      {step}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[
                s.savePctBtn,
                (!dirty || savingPct) && { opacity: dirty ? 0.7 : 0.5 },
              ]}
              onPress={handleSaveCompletion}
              disabled={savingPct || !dirty}
              activeOpacity={0.85}
            >
              {savingPct ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <CheckCircle2 size={16} color="#FFF" />
                  <Text style={s.savePctText}>
                    {dirty ? `Update Progress to ${completionPct}%` : 'Progress Saved'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Payout / Financials Card */}
          <View style={s.card}>
            <Text style={[s.sectionTitle, { marginBottom: 10 }]}>
              {isProjectBasedStaff ? 'Your Project Payout' : 'Financials & Payout'}
            </Text>

            {isProjectBasedStaff ? (
              <View style={{ gap: 10 }}>
                <View style={s.payoutHighlight}>
                  <Text style={s.payoutLabel}>Assigned Payout (Project Based)</Text>
                  <View style={s.amountRow}>
                    <IndianRupee size={20} color={C.emerald || C.caramelText} strokeWidth={2.5} />
                    <Text style={s.payoutValue}>
                      {Number(project.staffAmount || 0).toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
                <View style={s.finRow}>
                  <Text style={s.finLabel}>Paid Received</Text>
                  <Text style={[s.finVal, { color: '#15803D' }]}>
                    ₹{Number(payoutInfo?.paidAmount || 0).toLocaleString('en-IN')}
                  </Text>
                </View>
                <View style={s.finRow}>
                  <Text style={s.finLabel}>Remaining Balance</Text>
                  <Text
                    style={[
                      s.finVal,
                      {
                        color:
                          (payoutInfo
                            ? payoutInfo.balanceAmount
                            : Number(project.staffAmount || 0)) > 0
                            ? C.coralText
                            : '#15803D',
                      },
                    ]}
                  >
                    ₹
                    {Number(
                      payoutInfo
                        ? payoutInfo.balanceAmount
                        : project.staffAmount || 0
                    ).toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                <View style={s.finRow}>
                  <Text style={s.finLabel}>Project Value</Text>
                  <Text style={s.finVal}>
                    ₹{Number(project.amount || 0).toLocaleString('en-IN')}
                  </Text>
                </View>
                <View style={s.finRow}>
                  <Text style={s.finLabel}>Payment Status</Text>
                  <View style={[s.badge, { backgroundColor: payStyle.bg }]}>
                    <Text style={[s.badgeText, { color: payStyle.text }]}>
                      {project.paymentStatus}
                    </Text>
                  </View>
                </View>
                {project.paymentStatus !== 'Unpaid' && (
                  <View style={s.finRow}>
                    <Text style={s.finLabel}>Paid Amount</Text>
                    <Text style={s.finVal}>
                      ₹{Number(project.paymentAmount || 0).toLocaleString('en-IN')}
                    </Text>
                  </View>
                )}
                {project.assignedUserDetails?.salaryType === 'project_based' && (
                  <>
                    <View style={s.finRow}>
                      <Text style={s.finLabel}>Staff Payout ({project.assignedUserDetails.name})</Text>
                      <Text style={[s.finVal, { color: C.caramelText }]}>
                        ₹{Number(project.staffAmount || 0).toLocaleString('en-IN')}
                      </Text>
                    </View>
                    <View style={s.finRow}>
                      <Text style={s.finLabel}>Staff Paid</Text>
                      <Text style={[s.finVal, { color: '#15803D' }]}>
                        ₹{Number(payoutInfo?.paidAmount || 0).toLocaleString('en-IN')}
                      </Text>
                    </View>
                    <View style={s.finRow}>
                      <Text style={s.finLabel}>Staff Balance</Text>
                      <Text
                        style={[
                          s.finVal,
                          {
                            color:
                              (payoutInfo
                                ? payoutInfo.balanceAmount
                                : Number(project.staffAmount || 0)) > 0
                                ? C.coralText
                                : '#15803D',
                          },
                        ]}
                      >
                        ₹
                        {Number(
                          payoutInfo
                            ? payoutInfo.balanceAmount
                            : project.staffAmount || 0
                        ).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            )}
          </View>

          {/* Assignee & Client Info Card */}
          <View style={s.card}>
            <Text style={[s.sectionTitle, { marginBottom: 10 }]}>Team & Client</Text>

            {project.assignedUserDetails?.name ? (
              <View style={s.infoLine}>
                <User size={15} color={C.caramelText} />
                <View style={{ flex: 1 }}>
                  <Text style={s.infoPrimary}>
                    Assigned to {project.assignedUserDetails.name}
                  </Text>
                  <Text style={s.infoSecondary}>
                    @{project.assignedUserDetails.username} •{' '}
                    {project.assignedUserDetails.salaryType === 'project_based'
                      ? 'Project Based'
                      : 'Fixed Salary'}
                  </Text>
                </View>
              </View>
            ) : null}

            <View style={s.infoLine}>
              <User size={15} color={C.textSub} />
              <View style={{ flex: 1 }}>
                <Text style={s.infoPrimary}>
                  Client: {project.clientDetails?.clientName || '—'}
                </Text>
              </View>
            </View>

            {project.clientDetails?.clientPhone ? (
              <View style={s.infoLine}>
                <Phone size={15} color={C.textSub} />
                <Text style={s.infoSecondary}>{project.clientDetails.clientPhone}</Text>
              </View>
            ) : null}

            {project.clientDetails?.clientEmail ? (
              <View style={s.infoLine}>
                <Mail size={15} color={C.textSub} />
                <Text style={s.infoSecondary}>{project.clientDetails.clientEmail}</Text>
              </View>
            ) : null}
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
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  orgLogo: { width: 46, height: 46, borderRadius: 12, borderWidth: 1, borderColor: C.border },
  orgLogoPlaceholder: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  projectTitle: { fontFamily: 'Outfit-Bold', fontSize: 16.5, color: C.text },
  orgSub: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontFamily: 'Outfit-SemiBold', fontSize: 11.5 },
  descText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 13.5,
    color: C.textSub,
    lineHeight: 20,
    marginBottom: 12,
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
  },
  infoChipText: { fontFamily: 'Outfit-Medium', fontSize: 12, color: C.text },
  sliderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: { fontFamily: 'Outfit-SemiBold', fontSize: 15, color: C.text },
  pctValue: { fontFamily: 'Outfit-Bold', fontSize: 20, color: C.caramelText },
  sliderTouchArea: {
    height: 36,
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 12,
  },
  sliderTrack: {
    height: 10,
    borderRadius: 6,
    backgroundColor: C.borderLight || C.border,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: C.caramel,
    borderRadius: 6,
  },
  sliderThumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 3,
    borderColor: C.caramel,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 14 },
  quickChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: C.bg,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  quickChipActive: { backgroundColor: C.caramelBg, borderColor: C.caramel },
  quickChipText: { fontFamily: 'Outfit-Medium', fontSize: 12, color: C.textSub },
  quickChipTextActive: { fontFamily: 'Outfit-SemiBold', color: C.caramelText },
  savePctBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: C.caramel,
  },
  savePctText: { fontFamily: 'Outfit-SemiBold', fontSize: 14, color: '#FFF' },
  payoutHighlight: {
    backgroundColor: C.emeraldBg || C.caramelBg,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: C.emeraldBorder || C.border,
  },
  payoutLabel: { fontFamily: 'Outfit-Medium', fontSize: 12.5, color: C.textSub, marginBottom: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  payoutValue: { fontFamily: 'Outfit-Bold', fontSize: 22, color: C.text },
  finRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  finLabel: { fontFamily: 'Outfit-Regular', fontSize: 13.5, color: C.textSub },
  finVal: { fontFamily: 'Outfit-SemiBold', fontSize: 14.5, color: C.text },
  infoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  infoPrimary: { fontFamily: 'Outfit-SemiBold', fontSize: 13.5, color: C.text },
  infoSecondary: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub },
});
