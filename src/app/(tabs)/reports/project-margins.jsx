import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  TrendingUp,
  TrendingDown,
  FolderKanban,
  Wallet,
  Plus,
} from 'lucide-react-native';

import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { C } from '@/constants/appTheme';
import { DrawerAvatarButton } from '@/components/ui/AppDrawer';
import { toast } from '@/components/ui/ToastProvider';

export default function ProjectMarginsReportScreen() {
  const insets = useSafeAreaInsets();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchReport = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const res = await authFetch(ENDPOINTS.GET_PROJECT_MARGIN_REPORT);
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setData(json.data);
      } else {
        toast.error('Report Error', json.message || 'Could not load project margin report.');
      }
    } catch {
      toast.error('Connection Issue', 'Unable to fetch project margin report.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchReport(Boolean(data));
    }, [fetchReport])
  );

  const summary = data?.summary || {
    totalProjects: 0,
    totalProjectValue: 0,
    totalRevenueCollected: 0,
    totalProjectCost: 0,
    totalMargin: 0,
    overallMarginPct: 0,
  };
  const projectMargins = data?.projectMargins || [];
  const isPositive = summary.totalMargin >= 0;

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <ScrollView
        contentContainerStyle={[
          s.scrollContent,
          { paddingTop: Math.max(insets.top + 10, 20), paddingBottom: 28 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchReport(true);
            }}
            colors={[C.caramel]}
            tintColor={C.caramel}
          />
        }
      >
        {/* Header */}
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <Text style={s.headerTitle}>Project Margins</Text>
            <Text style={s.headerSub}>Revenue collected vs. project expenses</Text>
          </View>
          <TouchableOpacity
            style={s.addCostBtn}
            onPress={() => router.push('/project-costs/cost-form')}
            activeOpacity={0.85}
          >
            <Plus size={14} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={s.addCostText}>Add Cost</Text>
          </TouchableOpacity>
          <DrawerAvatarButton />
        </View>

        {loading && !data ? (
          <View style={s.loaderWrap}>
            <ActivityIndicator size="large" color={C.caramel} />
            <Text style={s.loadingText}>Calculating project margins…</Text>
          </View>
        ) : (
          <>
            {/* 2x2 Summary KPIs */}
            <View style={s.kpiGrid}>
              <View style={[s.kpiCard, { borderTopColor: '#0D9488' }]}>
                <Text style={s.kpiTitle}>COLLECTED REVENUE</Text>
                <Text style={s.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                  ₹{Number(summary.totalRevenueCollected || 0).toLocaleString('en-IN')}
                </Text>
                <Text style={s.kpiFoot}>
                  Across {summary.totalProjects} projects
                </Text>
              </View>

              <View style={[s.kpiCard, { borderTopColor: '#DC2626' }]}>
                <Text style={s.kpiTitle}>TOTAL EXPENSES</Text>
                <Text style={[s.kpiValue, { color: '#B91C1C' }]} numberOfLines={1} adjustsFontSizeToFit>
                  ₹{Number(summary.totalProjectCost || 0).toLocaleString('en-IN')}
                </Text>
                <Text style={s.kpiFoot}>Staff, rent &amp; costs</Text>
              </View>

              <View
                style={[
                  s.kpiCard,
                  { borderTopColor: isPositive ? '#16A34A' : '#DC2626' },
                ]}
              >
                <Text style={s.kpiTitle}>NET MARGIN</Text>
                <View style={s.deltaRow}>
                  {isPositive ? (
                    <TrendingUp size={15} color="#15803D" />
                  ) : (
                    <TrendingDown size={15} color="#B91C1C" />
                  )}
                  <Text
                    style={[
                      s.kpiValue,
                      { color: isPositive ? '#15803D' : '#B91C1C' },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    ₹{Number(summary.totalMargin || 0).toLocaleString('en-IN')}
                  </Text>
                </View>
                <Text style={s.kpiFoot}>Collected − Expenses</Text>
              </View>

              <View style={[s.kpiCard, { borderTopColor: C.caramel }]}>
                <Text style={s.kpiTitle}>MARGIN %</Text>
                <Text style={s.kpiValue}>{summary.overallMarginPct}%</Text>
                <Text style={s.kpiFoot}>Overall profitability</Text>
              </View>
            </View>

            {/* Per-Project Breakdown */}
            <View style={s.sectionHeaderRow}>
              <FolderKanban size={16} color={C.caramelText} />
              <Text style={s.sectionTitle}>Project-wise Margin</Text>
            </View>

            {projectMargins.length === 0 ? (
              <View style={s.emptyBox}>
                <Wallet size={28} color={C.caramel} />
                <Text style={s.emptyText}>No projects found yet.</Text>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                {projectMargins.map((pm) => {
                  const pos = pm.margin >= 0;
                  const categories = Object.entries(pm.breakdown || {});
                  return (
                    <TouchableOpacity
                      key={pm._id}
                      style={s.projCard}
                      onPress={() =>
                        router.push({
                          pathname: '/projects/project-detail',
                          params: { id: pm._id },
                        })
                      }
                      activeOpacity={0.85}
                    >
                      <View style={s.projTop}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.projTitle} numberOfLines={1}>
                            {pm.projectTitle}
                          </Text>
                          <Text style={s.projOrg} numberOfLines={1}>
                            {pm.organizationName} • {pm.service}
                          </Text>
                        </View>
                        <View
                          style={[
                            s.marginBadge,
                            { backgroundColor: pos ? '#DCFCE7' : '#FEE2E2' },
                          ]}
                        >
                          <Text
                            style={[
                              s.marginBadgeText,
                              { color: pos ? '#15803D' : '#B91C1C' },
                            ]}
                          >
                            {pos ? '+' : ''}₹{Number(pm.margin).toLocaleString('en-IN')} ({pm.marginPct}%)
                          </Text>
                        </View>
                      </View>

                      <View style={s.metricsRow}>
                        <View style={s.metricCol}>
                          <Text style={s.metricLabel}>Project Value</Text>
                          <Text style={s.metricVal}>
                            ₹{Number(pm.projectAmount).toLocaleString('en-IN')}
                          </Text>
                        </View>
                        <View style={s.metricCol}>
                          <Text style={s.metricLabel}>Collected</Text>
                          <Text style={s.metricVal}>
                            ₹{Number(pm.paidAmount).toLocaleString('en-IN')}
                          </Text>
                        </View>
                        <View style={s.metricCol}>
                          <Text style={s.metricLabel}>Expenses ({pm.costCount})</Text>
                          <Text style={[s.metricVal, { color: '#B91C1C' }]}>
                            ₹{Number(pm.totalCost).toLocaleString('en-IN')}
                          </Text>
                        </View>
                      </View>

                      {categories.length > 0 && (
                        <View style={s.catWrap}>
                          {categories.map(([cat, val]) => (
                            <View key={cat} style={s.catChip}>
                              <Text style={s.catChipText}>
                                {cat}: ₹{Number(val).toLocaleString('en-IN')}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  scrollContent: { paddingHorizontal: 18 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  headerTitle: { fontFamily: 'Outfit-Bold', fontSize: 20, color: C.text },
  headerSub: { fontFamily: 'Outfit-Regular', fontSize: 12.5, color: C.textSub },
  addCostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.caramel,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addCostText: { fontFamily: 'Outfit-Bold', fontSize: 12, color: '#FFFFFF' },
  loaderWrap: { alignItems: 'center', paddingVertical: 60, gap: 10 },
  loadingText: { fontFamily: 'Outfit-Medium', fontSize: 13.5, color: C.textSub },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  kpiCard: {
    width: '48.4%',
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    borderTopWidth: 3,
    padding: 13,
  },
  kpiTitle: { fontFamily: 'Outfit-Bold', fontSize: 10.5, color: C.textSub, letterSpacing: 0.5 },
  kpiValue: { fontFamily: 'Outfit-Bold', fontSize: 19, color: C.text, marginTop: 4 },
  kpiFoot: { fontFamily: 'Outfit-Regular', fontSize: 11.5, color: C.textMuted, marginTop: 3 },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontFamily: 'Outfit-Bold', fontSize: 15.5, color: C.text },
  emptyBox: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { fontFamily: 'Outfit-Medium', fontSize: 13.5, color: C.textSub },
  projCard: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 10,
  },
  projTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  projTitle: { fontFamily: 'Outfit-Bold', fontSize: 14.5, color: C.text },
  projOrg: { fontFamily: 'Outfit-Regular', fontSize: 12, color: C.textSub, marginTop: 1 },
  marginBadge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  marginBadgeText: { fontFamily: 'Outfit-Bold', fontSize: 11.5 },
  metricsRow: {
    flexDirection: 'row',
    backgroundColor: C.bg,
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  metricCol: { flex: 1 },
  metricLabel: { fontFamily: 'Outfit-Regular', fontSize: 11, color: C.textSub },
  metricVal: { fontFamily: 'Outfit-Bold', fontSize: 13, color: C.text, marginTop: 2 },
  catWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catChip: {
    backgroundColor: C.caramelBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  catChipText: { fontFamily: 'Outfit-SemiBold', fontSize: 11, color: C.caramelText },
});
