import React, { useState, useCallback, useMemo } from 'react';
import {
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import {
  TrendingUp,
  TrendingDown,
  Filter,
  RefreshCw,
  BarChart3,
  PieChart as PieIcon,
  Table2,
} from 'lucide-react-native';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached } from '@/utils/cache';
import PageHeader from '@/components/ui/PageHeader';

// Power BI Classic Analytical Palette
const PBI = {
  canvas: '#F3F2F1',
  tile: '#FFFFFF',
  border: '#E1DFDD',
  divider: '#EDEBE9',
  text: '#252423',
  textSub: '#605E5C',
  textMuted: '#8A8886',
  teal: '#01B8AA',
  navy: '#374649',
  cobalt: '#3599B8',
  amber: '#F2C80F',
  coral: '#FD625E',
  purple: '#8B5CF6',
  greenText: '#107C10',
  greenBg: '#DFF6DD',
  redText: '#A80000',
  redBg: '#FDE7E9',
  rowAlt: '#FAF9F8',
};

const SERVICE_COLORS = [
  PBI.teal,
  PBI.cobalt,
  PBI.navy,
  PBI.amber,
  PBI.coral,
  PBI.purple,
];

function formatCompact(amount) {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2).replace(/\.?0+$/, '')}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2).replace(/\.?0+$/, '')}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹${num.toLocaleString('en-IN')}`;
}

export default function RevenueReportScreen() {
  const { width } = useWindowDimensions();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [periodTab, setPeriodTab] = useState('monthly'); // 'monthly' | 'quarterly' | 'yearly'
  const [selectedBar, setSelectedBar] = useState(null);

  const loadData = useCallback(async () => {
    const cached = await getCached('report_revenue');
    if (cached) {
      setData(cached);
      setLoading(false);
    }
    try {
      const res = await authFetch(ENDPOINTS.GET_REVENUE_REPORT);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        setCached('report_revenue', json.data);
      }
    } catch (err) {
      console.error('Error fetching revenue report:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const summary = data?.summary || {
    totalRevenue: 0,
    totalReceipts: 0,
    currentMonthRevenue: 0,
    prevMonthRevenue: 0,
    salesGrowthPercentage: 0,
    currentYear: new Date().getFullYear(),
  };

  const salesGrowth = summary.salesGrowthPercentage ?? summary.growthPercentage ?? 0;
  const isGrowthPositive = salesGrowth >= 0;

  const periodList = useMemo(() => {
    if (periodTab === 'monthly') return data?.monthlyRevenue || [];
    if (periodTab === 'quarterly') return data?.quarterlyRevenue || [];
    return data?.yearlyRevenue || [];
  }, [data, periodTab]);

  const maxPeriodRevenue = useMemo(
    () => Math.max(...periodList.map((p) => p.revenue || 0), 1),
    [periodList]
  );

  const barChartData = useMemo(() => {
    return periodList.map((item, idx) => {
      const label = String(item.month || item.quarter || item.year || '');
      const val = Number(item.revenue) || 0;
      const isSelected = selectedBar?.idx === idx;
      const isHighest = val > 0 && val === maxPeriodRevenue;
      return {
        value: val,
        label,
        frontColor: isSelected ? PBI.navy : isHighest ? PBI.cobalt : PBI.teal,
        topLabelComponent: () =>
          val > 0 ? (
            <Text style={s.barTopLabel}>{formatCompact(val)}</Text>
          ) : null,
        onPress: () =>
          setSelectedBar((prev) =>
            prev?.idx === idx
              ? null
              : {
                idx,
                label: item.label ? `${label} (${item.label})` : label,
                revenue: val,
                count: item.receiptsCount ?? item.count ?? 0,
              }
          ),
      };
    });
  }, [periodList, maxPeriodRevenue, selectedBar]);

  const servicePieData = useMemo(() => {
    const list = data?.revenueByService || [];
    return list
      .filter((svc) => svc.revenue > 0)
      .map((svc, idx) => ({
        value: svc.revenue,
        color: SERVICE_COLORS[idx % SERVICE_COLORS.length],
        text: `${svc.percentage}%`,
        name: svc.serviceName,
        percentage: svc.percentage,
      }));
  }, [data]);

  const clientsList = data?.revenueByClient || [];
  const maxClientRev = useMemo(
    () => Math.max(...clientsList.map((c) => c.revenue || 0), 1),
    [clientsList]
  );

  const billsSummary = data?.billsSummary || {
    billsCount: 0,
    totalBillAmount: 0,
    totalInhousePrice: 0,
    totalSellingPrice: 0,
    totalBillsMargin: 0,
  };
  const billsMarginList = data?.billsMarginList || [];
  const isBillsMarginPositive = billsSummary.totalBillsMargin >= 0;

  const projectsSummary = data?.projectsSummary || {
    projectsCount: 0,
    totalProjectValue: 0,
    totalProjectsRevenue: 0,
    paidProjectsCount: 0,
    partialProjectsCount: 0,
  };
  const projectsRevenueList = data?.projectsRevenueList || [];

  const chartWidth = Math.min(width - 96, 560);

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={PBI.canvas} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            colors={[PBI.teal]}
            tintColor={PBI.teal}
          />
        }
      >
        <PageHeader
          navTitle="Revenue Report"
          heading="Revenue & Sales Overview"
          subtitle={`Realized cash-flow report • FY ${summary.currentYear}`}
        />

        <View style={s.container}>
          {/* Power BI Slicer / Filter Ribbon */}
          <View style={s.slicerBar}>
            <View style={s.slicerLeft}>
              <Filter size={13} color={PBI.textSub} />
              <Text style={s.slicerLabel}>PERIOD</Text>
            </View>
            <View style={s.slicerPills}>
              {['monthly', 'quarterly', 'yearly'].map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[s.slicerBtn, periodTab === tab && s.slicerBtnActive]}
                  onPress={() => {
                    setPeriodTab(tab);
                    setSelectedBar(null);
                  }}
                  activeOpacity={0.75}
                >
                  <Text style={[s.slicerBtnText, periodTab === tab && s.slicerBtnTextActive]}>
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={s.refreshBtn}
                onPress={() => {
                  setRefreshing(true);
                  loadData();
                }}
                activeOpacity={0.7}
              >
                <RefreshCw size={13} color={PBI.textSub} />
              </TouchableOpacity>
            </View>
          </View>

          {loading && !data ? (
            <View style={s.loaderWrap}>
              <ActivityIndicator size="large" color={PBI.teal} />
              <Text style={s.loadingText}>Loading Revenue Reports..</Text>
            </View>
          ) : (
            <>
              {/* 2x2 Power BI KPI Card Grid */}
              <View style={s.kpiGrid}>
                <View style={[s.kpiCard, { borderTopColor: PBI.teal }]}>
                  <Text style={s.kpiTitle}>TOTAL REVENUE</Text>
                  <Text style={s.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                    ₹{summary.totalRevenue.toLocaleString('en-IN')}
                  </Text>
                  <Text style={s.kpiFoot}>Projects &amp; Receipts</Text>
                </View>

                <View style={[s.kpiCard, { borderTopColor: PBI.cobalt }]}>
                  <Text style={s.kpiTitle}>THIS MONTH</Text>
                  <Text style={s.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                    ₹{summary.currentMonthRevenue.toLocaleString('en-IN')}
                  </Text>
                  <Text style={s.kpiFoot}>Prev: {formatCompact(summary.prevMonthRevenue)}</Text>
                </View>

                <View
                  style={[
                    s.kpiCard,
                    { borderTopColor: isGrowthPositive ? PBI.greenText : PBI.redText },
                  ]}
                >
                  <Text style={s.kpiTitle}>SALES GROWTH</Text>
                  <View style={s.kpiDeltaRow}>
                    {isGrowthPositive ? (
                      <TrendingUp size={16} color={PBI.greenText} />
                    ) : (
                      <TrendingDown size={16} color={PBI.redText} />
                    )}
                    <Text
                      style={[
                        s.kpiValue,
                        { color: isGrowthPositive ? PBI.greenText : PBI.redText },
                      ]}
                    >
                      {isGrowthPositive ? `+${salesGrowth}%` : `${salesGrowth}%`}
                    </Text>
                  </View>
                  <View
                    style={[
                      s.kpiTag,
                      { backgroundColor: isGrowthPositive ? PBI.greenBg : PBI.redBg },
                    ]}
                  >
                    <Text
                      style={[
                        s.kpiTagText,
                        { color: isGrowthPositive ? PBI.greenText : PBI.redText },
                      ]}
                    >
                      {isGrowthPositive ? 'Positive Trend' : 'Decline vs Prev'}
                    </Text>
                  </View>
                </View>

                <View style={[s.kpiCard, { borderTopColor: PBI.amber }]}>
                  <Text style={s.kpiTitle}>RECEIPTS COUNT</Text>
                  <Text style={s.kpiValue}>{summary.totalReceipts}</Text>
                  <Text style={s.kpiFoot}>Verified payments</Text>
                </View>
              </View>

              {/* Visual 1: Clustered Column Chart */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <BarChart3 size={14} color={PBI.teal} />
                    <Text style={s.visualTitle}>
                      Revenue by {periodTab === 'monthly' ? 'Month' : periodTab === 'quarterly' ? 'Quarter' : 'Year'}
                    </Text>
                  </View>
                  <Text style={s.visualHint}>Tap a bar to inspect</Text>
                </View>

                {selectedBar && (
                  <View style={s.tooltipBanner}>
                    <Text style={s.tooltipLabel}>{selectedBar.label}</Text>
                    <Text style={s.tooltipValue}>
                      ₹{selectedBar.revenue.toLocaleString('en-IN')} ({selectedBar.count} receipts)
                    </Text>
                  </View>
                )}

                {barChartData.length === 0 ? (
                  <Text style={s.emptyText}>No revenue data for this period.</Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={s.chartBox}>
                      <BarChart
                        data={barChartData}
                        width={Math.max(chartWidth, barChartData.length * 42)}
                        height={175}
                        barWidth={periodTab === 'monthly' ? 20 : 36}
                        spacing={periodTab === 'monthly' ? 16 : 28}
                        initialSpacing={12}
                        noOfSections={4}
                        maxValue={Math.ceil(maxPeriodRevenue * 1.2)}
                        yAxisThickness={0}
                        xAxisThickness={1}
                        xAxisColor={PBI.border}
                        rulesColor={PBI.divider}
                        rulesType="dashed"
                        formatYLabel={(val) => formatCompact(val)}
                        yAxisLabelWidth={46}
                        yAxisTextStyle={s.axisText}
                        xAxisLabelTextStyle={s.axisText}
                        isAnimated
                        animationDuration={400}
                      />
                    </View>
                  </ScrollView>
                )}
              </View>

              {/* Visual 2: Donut Chart - Revenue by Service */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <PieIcon size={14} color={PBI.cobalt} />
                    <Text style={s.visualTitle}>Revenue Mix by Service</Text>
                  </View>
                  <Text style={s.visualHint}>Share %</Text>
                </View>

                {servicePieData.length === 0 ? (
                  <Text style={s.emptyText}>No service allocation data found.</Text>
                ) : (
                  <View style={s.donutWrap}>
                    <View style={s.donutCenterWrap}>
                      <PieChart
                        donut
                        focusOnPress
                        radius={68}
                        innerRadius={43}
                        innerCircleColor={PBI.tile}
                        data={servicePieData}
                        centerLabelComponent={() => (
                          <View style={s.donutCenter}>
                            <Text style={s.donutCenterVal}>{formatCompact(summary.totalRevenue)}</Text>
                            <Text style={s.donutCenterSub}>Total</Text>
                          </View>
                        )}
                      />
                    </View>

                    <View style={s.legendList}>
                      {(data?.revenueByService || []).map((svc, idx) => (
                        <View key={idx} style={s.legendRow}>
                          <View
                            style={[
                              s.legendSwatch,
                              { backgroundColor: SERVICE_COLORS[idx % SERVICE_COLORS.length] },
                            ]}
                          />
                          <Text style={s.legendName} numberOfLines={1}>
                            {svc.serviceName}
                          </Text>
                          {idx === 0 && svc.revenue > 0 && (
                            <View style={s.topSellerBadge}>
                              <Text style={s.topSellerText}>TOP SELLING</Text>
                            </View>
                          )}
                          <Text style={s.legendVal}>{formatCompact(svc.revenue)}</Text>
                          <Text style={s.legendPct}>{svc.percentage}%</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>

              {/* Visual 3: Power BI Matrix Table with Conditional Data Bars - Revenue by Client */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <Table2 size={14} color={PBI.navy} />
                    <Text style={s.visualTitle}>Client Revenue Matrix</Text>
                  </View>
                  <Text style={s.visualHint}>{clientsList.length} Clients</Text>
                </View>

                {clientsList.length === 0 ? (
                  <Text style={s.emptyText}>No client receipts recorded yet.</Text>
                ) : (
                  <View style={s.matrixTable}>
                    {/* Table Header */}
                    <View style={s.matrixHeaderRow}>
                      <Text style={[s.matrixTh, { flex: 1.8 }]}>Client Organization</Text>
                      <Text style={[s.matrixTh, { width: 44, textAlign: 'center' }]}>Rec</Text>
                      <Text style={[s.matrixTh, { flex: 1.3, textAlign: 'right' }]}>Revenue</Text>
                    </View>

                    {/* Table Rows */}
                    {clientsList.map((cl, idx) => {
                      const barPct = Math.round((cl.revenue / maxClientRev) * 100);
                      return (
                        <View
                          key={idx}
                          style={[s.matrixRow, idx % 2 === 1 && { backgroundColor: PBI.rowAlt }]}
                        >
                          <View style={{ flex: 1.8, paddingRight: 8 }}>
                            <Text style={s.matrixOrg} numberOfLines={1}>
                              {cl.organizationName}
                            </Text>
                            {cl.clientName ? (
                              <Text style={s.matrixSub} numberOfLines={1}>
                                {cl.clientName}
                              </Text>
                            ) : null}
                          </View>

                          <Text style={[s.matrixCount, { width: 44, textAlign: 'center' }]}>
                            {cl.receiptsCount}
                          </Text>

                          <View style={{ flex: 1.3, alignItems: 'flex-end' }}>
                            <Text style={s.matrixAmt}>₹{cl.revenue.toLocaleString('en-IN')}</Text>
                            {/* Power BI Inline Data Bar */}
                            <View style={s.dataBarTrack}>
                              <View
                                style={[
                                  s.dataBarFill,
                                  { width: `${Math.max(barPct, cl.revenue > 0 ? 4 : 0)}%` },
                                ]}
                              />
                            </View>
                            <Text style={s.matrixPct}>{cl.percentage}%</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Visual 4: Power BI Matrix Table - Margin Earned from Vendor Bills */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <Table2 size={14} color={PBI.greenText} />
                    <Text style={s.visualTitle}>Vendor Bills Margin Breakdown</Text>
                  </View>
                  <Text style={s.visualHint}>{billsMarginList.length} Bills</Text>
                </View>

                {billsMarginList.length === 0 ? (
                  <Text style={s.emptyText}>No vendor bills recorded yet.</Text>
                ) : (
                  <View style={s.matrixTable}>
                    <View style={s.matrixHeaderRow}>
                      <Text style={[s.matrixTh, { flex: 1.7 }]}>Bill / Vendor</Text>
                      <Text style={[s.matrixTh, { flex: 0.9, textAlign: 'right' }]}>Inh</Text>
                      <Text style={[s.matrixTh, { flex: 0.9, textAlign: 'right' }]}>Sell</Text>
                      <Text style={[s.matrixTh, { flex: 1.0, textAlign: 'right' }]}>Margin</Text>
                    </View>

                    {billsMarginList.map((b, idx) => {
                      const pos = b.margin >= 0;
                      return (
                        <View
                          key={b._id || idx}
                          style={[s.matrixRow, idx % 2 === 1 && { backgroundColor: PBI.rowAlt }]}
                        >
                          <View style={{ flex: 1.7, paddingRight: 6 }}>
                            <Text style={s.matrixOrg} numberOfLines={1}>
                              {b.billNumber} • {b.billSubject}
                            </Text>
                            <Text style={s.matrixSub} numberOfLines={1}>
                              {b.vendorName}
                              {b.projectTitle ? ` (${b.projectTitle})` : ''}
                            </Text>
                          </View>

                          <Text style={[s.matrixCount, { flex: 0.9, textAlign: 'right' }]}>
                            {formatCompact(b.inhousePrice)}
                          </Text>

                          <Text style={[s.matrixCount, { flex: 0.9, textAlign: 'right' }]}>
                            {formatCompact(b.sellingPrice)}
                          </Text>

                          <View style={{ flex: 1.0, alignItems: 'flex-end' }}>
                            <Text
                              style={[
                                s.matrixAmt,
                                { color: pos ? PBI.greenText : PBI.redText },
                              ]}
                            >
                              {pos ? '+' : ''}₹{b.margin.toLocaleString('en-IN')}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Visual 5: Power BI Matrix Table - Revenue Earned via Projects */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <Table2 size={14} color={PBI.cobalt} />
                    <Text style={s.visualTitle}>Project Revenue Breakdown</Text>
                  </View>
                  <Text style={s.visualHint}>{projectsRevenueList.length} Projects</Text>
                </View>

                {projectsRevenueList.length === 0 ? (
                  <Text style={s.emptyText}>No projects recorded yet.</Text>
                ) : (
                  <View style={s.matrixTable}>
                    <View style={s.matrixHeaderRow}>
                      <Text style={[s.matrixTh, { flex: 1.7 }]}>Project / Client</Text>
                      <Text style={[s.matrixTh, { width: 64, textAlign: 'center' }]}>Status</Text>
                      <Text style={[s.matrixTh, { flex: 1.1, textAlign: 'right' }]}>Earned</Text>
                    </View>

                    {projectsRevenueList.map((proj, idx) => (
                      <View
                        key={proj._id || idx}
                        style={[s.matrixRow, idx % 2 === 1 && { backgroundColor: PBI.rowAlt }]}
                      >
                        <View style={{ flex: 1.7, paddingRight: 8 }}>
                          <Text style={s.matrixOrg} numberOfLines={1}>
                            {proj.projectTitle}
                          </Text>
                          <Text style={s.matrixSub} numberOfLines={1}>
                            {proj.organizationName}
                            {proj.service ? ` • ${proj.service}` : ''}
                          </Text>
                        </View>

                        <View style={{ width: 64, alignItems: 'center' }}>
                          <View
                            style={[
                              s.kpiTag,
                              {
                                marginTop: 0,
                                backgroundColor:
                                  proj.paymentStatus === 'Paid'
                                    ? PBI.greenBg
                                    : proj.paymentStatus === 'Partial'
                                      ? '#FFF4CE'
                                      : PBI.redBg,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                s.kpiTagText,
                                {
                                  color:
                                    proj.paymentStatus === 'Paid'
                                      ? PBI.greenText
                                      : proj.paymentStatus === 'Partial'
                                        ? '#8A5A00'
                                        : PBI.redText,
                                },
                              ]}
                            >
                              {proj.paymentStatus}
                            </Text>
                          </View>
                        </View>

                        <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                          <Text style={s.matrixAmt}>
                            ₹{proj.paymentAmount.toLocaleString('en-IN')}
                          </Text>
                          <View style={s.dataBarTrack}>
                            <View
                              style={[
                                s.dataBarFill,
                                {
                                  width: `${Math.max(proj.percentage, proj.paymentAmount > 0 ? 4 : 0)}%`,
                                  backgroundColor: PBI.cobalt,
                                },
                              ]}
                            />
                          </View>
                          <Text style={s.matrixPct}>
                            / {formatCompact(proj.amount)} ({proj.percentage}%)
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: PBI.canvas },
  content: { paddingBottom: 36 },
  container: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 14 },

  // Power BI Slicer Bar
  slicerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: PBI.tile,
    borderWidth: 1,
    borderColor: PBI.border,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  slicerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slicerLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: PBI.textSub,
    letterSpacing: 0.6,
  },
  slicerPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slicerBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
    backgroundColor: PBI.canvas,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  slicerBtnActive: {
    backgroundColor: PBI.navy,
    borderColor: PBI.navy,
  },
  slicerBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: PBI.textSub,
  },
  slicerBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  refreshBtn: {
    padding: 6,
    borderRadius: 4,
    backgroundColor: PBI.canvas,
    marginLeft: 4,
  },

  loaderWrap: { paddingVertical: 60, alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 12.5, color: PBI.textSub },

  // Power BI 2x2 KPI Grid
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  kpiCard: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: PBI.tile,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: PBI.border,
    borderTopWidth: 3,
    paddingHorizontal: 12,
    paddingVertical: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  kpiTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: PBI.textSub,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 21,
    fontWeight: '800',
    color: PBI.text,
    letterSpacing: -0.4,
  },
  kpiFoot: {
    fontSize: 11,
    color: PBI.textMuted,
    marginTop: 4,
  },
  kpiDeltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  kpiTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    marginTop: 4,
  },
  kpiTagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  kpiCardFull: {
    flexBasis: '100%',
  },
  kpiFullRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  // Visual Tile
  visualTile: {
    backgroundColor: PBI.tile,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: PBI.border,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  visualHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: PBI.divider,
    paddingBottom: 8,
    marginBottom: 12,
  },
  visualTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  visualTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: PBI.text,
  },
  visualHint: {
    fontSize: 10.5,
    color: PBI.textMuted,
    fontWeight: '600',
  },

  tooltipBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: PBI.navy,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  tooltipLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tooltipValue: {
    fontSize: 11.5,
    fontWeight: '700',
    color: PBI.teal,
  },

  chartBox: {
    paddingTop: 10,
    paddingRight: 10,
  },
  barTopLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: PBI.textSub,
    marginBottom: 3,
  },
  axisText: {
    fontSize: 10,
    color: PBI.textMuted,
  },

  // Donut Section
  donutWrap: {
    gap: 14,
  },
  donutCenterWrap: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  donutCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenterVal: {
    fontSize: 14,
    fontWeight: '800',
    color: PBI.text,
  },
  donutCenterSub: {
    fontSize: 10,
    color: PBI.textMuted,
  },
  legendList: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: PBI.divider,
    paddingTop: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  legendName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: PBI.text,
  },
  legendVal: {
    fontSize: 12,
    fontWeight: '700',
    color: PBI.text,
  },
  legendPct: {
    fontSize: 11,
    fontWeight: '600',
    color: PBI.textMuted,
    width: 42,
    textAlign: 'right',
  },
  topSellerBadge: {
    backgroundColor: PBI.greenBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
  },
  topSellerText: {
    fontSize: 9,
    fontWeight: '800',
    color: PBI.greenText,
    letterSpacing: 0.4,
  },

  // Power BI Matrix Table
  matrixTable: {
    borderWidth: 1,
    borderColor: PBI.divider,
    borderRadius: 4,
    overflow: 'hidden',
  },
  matrixHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PBI.canvas,
    borderBottomWidth: 1.5,
    borderBottomColor: PBI.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  matrixTh: {
    fontSize: 10.5,
    fontWeight: '700',
    color: PBI.textSub,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  matrixRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: PBI.divider,
  },
  matrixOrg: {
    fontSize: 12.5,
    fontWeight: '700',
    color: PBI.text,
  },
  matrixSub: {
    fontSize: 10.5,
    color: PBI.textMuted,
    marginTop: 1,
  },
  matrixCount: {
    fontSize: 12,
    fontWeight: '600',
    color: PBI.textSub,
  },
  matrixAmt: {
    fontSize: 12.5,
    fontWeight: '700',
    color: PBI.text,
  },
  dataBarTrack: {
    width: '100%',
    height: 5,
    backgroundColor: PBI.divider,
    borderRadius: 1,
    marginTop: 4,
    overflow: 'hidden',
  },
  dataBarFill: {
    height: '100%',
    backgroundColor: PBI.teal,
  },
  matrixPct: {
    fontSize: 10,
    color: PBI.textMuted,
    marginTop: 2,
  },
  emptyText: {
    fontSize: 12.5,
    color: PBI.textMuted,
    textAlign: 'center',
    paddingVertical: 18,
  },
});
