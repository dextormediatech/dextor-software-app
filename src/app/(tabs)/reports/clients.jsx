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
import { useFocusEffect, useRouter } from 'expo-router';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import {
  Filter,
  RefreshCw,
  BarChart3,
  PieChart as PieIcon,
  Table2,
  FileWarning,
  ChevronRight,
  CheckCircle2,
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
  orange: '#F28B30',
  coral: '#FD625E',
  greenText: '#107C10',
  greenBg: '#DFF6DD',
  redText: '#A80000',
  redBg: '#FDE7E9',
  amberText: '#8A5A00',
  amberBg: '#FFF4CE',
  rowAlt: '#FAF9F8',
};

const AGING_COLORS = {
  '0-30': PBI.teal,
  '31-60': PBI.amber,
  '61-90': PBI.orange,
  '90+': PBI.coral,
};

function formatCompact(amount) {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2).replace(/\.?0+$/, '')}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2).replace(/\.?0+$/, '')}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹${num.toLocaleString('en-IN')}`;
}

export default function OutstandingReportScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'overdue' | 'partial'

  const loadData = useCallback(async () => {
    const cached = await getCached('report_outstanding');
    if (cached) {
      setData(cached);
      setLoading(false);
    }
    try {
      const res = await authFetch(ENDPOINTS.GET_OUTSTANDING_REPORT);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        setCached('report_outstanding', json.data);
      }
    } catch (err) {
      console.error('Error fetching outstanding report:', err);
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
    totalPendingPayments: 0,
    totalInvoicesCount: 0,
    overdueCount: 0,
    totalOverdueAmount: 0,
    partialCount: 0,
    totalPartialAmount: 0,
  };

  const agingList = data?.agingList || [];
  const clientWiseList = data?.clientWiseOutstanding || [];
  const overdueInvoices = data?.overdueInvoices || [];
  const partiallyPaidInvoices = data?.partiallyPaidInvoices || [];

  const maxAgingAmt = useMemo(
    () => Math.max(...agingList.map((b) => b.amount || 0), 1),
    [agingList]
  );

  const agingBarData = useMemo(() => {
    return agingList.map((b) => ({
      value: b.amount || 0,
      label: b.label.replace(' Days', 'd'),
      frontColor: AGING_COLORS[b.key] || PBI.teal,
      topLabelComponent: () =>
        b.amount > 0 ? (
          <Text style={s.barTopLabel}>{formatCompact(b.amount)}</Text>
        ) : null,
    }));
  }, [agingList]);

  const agingPieData = useMemo(() => {
    return agingList
      .filter((b) => b.amount > 0)
      .map((b) => ({
        value: b.amount,
        color: AGING_COLORS[b.key] || PBI.teal,
        text: `${b.percentage}%`,
        label: b.label,
        count: b.count,
        percentage: b.percentage,
      }));
  }, [agingList]);

  const maxClientAmt = useMemo(
    () => Math.max(...clientWiseList.map((c) => c.totalOutstanding || 0), 1),
    [clientWiseList]
  );

  const filteredInvoices = useMemo(() => {
    if (activeFilter === 'overdue') return overdueInvoices;
    if (activeFilter === 'partial') return partiallyPaidInvoices;
    const seen = new Set();
    return [...overdueInvoices, ...partiallyPaidInvoices].filter((inv) => {
      if (seen.has(inv._id)) return false;
      seen.add(inv._id);
      return true;
    });
  }, [activeFilter, overdueInvoices, partiallyPaidInvoices]);

  const chartWidth = Math.min(width - 96, 540);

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
          navTitle="Outstanding Report"
          heading="Accounts Receivable & Aging"
          subtitle="Pending dues, overdue risk & client balances"
        />

        <View style={s.container}>
          {/* Power BI Slicer Ribbon */}
          <View style={s.slicerBar}>
            <View style={s.slicerLeft}>
              <Filter size={13} color={PBI.textSub} />
              <Text style={s.slicerLabel}>STATUS</Text>
            </View>
            <View style={s.slicerPills}>
              {[
                { key: 'all', label: 'All' },
                { key: 'overdue', label: `Overdue (${overdueInvoices.length})` },
                { key: 'partial', label: `Partial (${partiallyPaidInvoices.length})` },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[s.slicerBtn, activeFilter === tab.key && s.slicerBtnActive]}
                  onPress={() => setActiveFilter(tab.key)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.slicerBtnText, activeFilter === tab.key && s.slicerBtnTextActive]}>
                    {tab.label}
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
              <Text style={s.loadingText}>Loading receivables dataset...</Text>
            </View>
          ) : (
            <>
              {/* 2x2 Power BI KPI Grid */}
              <View style={s.kpiGrid}>
                <View style={[s.kpiCard, { borderTopColor: PBI.navy }]}>
                  <Text style={s.kpiTitle}>TOTAL OUTSTANDING</Text>
                  <Text style={s.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                    ₹{summary.totalPendingPayments.toLocaleString('en-IN')}
                  </Text>
                  <Text style={s.kpiFoot}>{summary.totalInvoicesCount} unpaid invoices</Text>
                </View>

                <View style={[s.kpiCard, { borderTopColor: PBI.coral }]}>
                  <Text style={s.kpiTitle}>OVERDUE AMOUNT</Text>
                  <Text
                    style={[s.kpiValue, summary.totalOverdueAmount > 0 && { color: PBI.redText }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    ₹{summary.totalOverdueAmount.toLocaleString('en-IN')}
                  </Text>
                  <View style={[s.kpiTag, { backgroundColor: PBI.redBg }]}>
                    <Text style={[s.kpiTagText, { color: PBI.redText }]}>
                      {summary.overdueCount} overdue
                    </Text>
                  </View>
                </View>

                <View style={[s.kpiCard, { borderTopColor: PBI.amber }]}>
                  <Text style={s.kpiTitle}>PARTIALLY PAID</Text>
                  <Text style={s.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                    ₹{summary.totalPartialAmount.toLocaleString('en-IN')}
                  </Text>
                  <View style={[s.kpiTag, { backgroundColor: PBI.amberBg }]}>
                    <Text style={[s.kpiTagText, { color: PBI.amberText }]}>
                      {summary.partialCount} partial
                    </Text>
                  </View>
                </View>

                <View style={[s.kpiCard, { borderTopColor: PBI.cobalt }]}>
                  <Text style={s.kpiTitle}>CLIENTS OWING</Text>
                  <Text style={s.kpiValue}>{clientWiseList.length}</Text>
                  <Text style={s.kpiFoot}>Active receivables</Text>
                </View>
              </View>

              {/* Visual 1: Payment Aging Column Chart */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <BarChart3 size={14} color={PBI.coral} />
                    <Text style={s.visualTitle}>Receivables Aging (Days Past Due)</Text>
                  </View>
                  <Text style={s.visualHint}>4 Buckets</Text>
                </View>

                <View style={s.chartBox}>
                  <BarChart
                    data={agingBarData}
                    width={chartWidth}
                    height={165}
                    barWidth={38}
                    spacing={28}
                    initialSpacing={18}
                    noOfSections={4}
                    maxValue={Math.ceil(maxAgingAmt * 1.2)}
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

                {/* Compact Bucket Summary Strip */}
                <View style={s.bucketStrip}>
                  {agingList.map((b) => (
                    <View key={b.key} style={s.bucketPill}>
                      <View
                        style={[
                          s.legendSwatch,
                          { backgroundColor: AGING_COLORS[b.key] || PBI.teal },
                        ]}
                      />
                      <Text style={s.bucketText}>
                        {b.label}: <Text style={{ fontWeight: '700', color: PBI.text }}>{b.count}</Text>
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Visual 2: Aging Mix Donut */}
              {agingPieData.length > 0 && (
                <View style={s.visualTile}>
                  <View style={s.visualHeader}>
                    <View style={s.visualTitleWrap}>
                      <PieIcon size={14} color={PBI.navy} />
                      <Text style={s.visualTitle}>Aging Exposure Share</Text>
                    </View>
                    <Text style={s.visualHint}>% of Total</Text>
                  </View>

                  <View style={s.donutWrap}>
                    <View style={s.donutCenterWrap}>
                      <PieChart
                        donut
                        focusOnPress
                        radius={62}
                        innerRadius={40}
                        innerCircleColor={PBI.tile}
                        data={agingPieData}
                        centerLabelComponent={() => (
                          <View style={s.donutCenter}>
                            <Text style={s.donutCenterVal}>
                              {formatCompact(summary.totalPendingPayments)}
                            </Text>
                            <Text style={s.donutCenterSub}>Pending</Text>
                          </View>
                        )}
                      />
                    </View>

                    <View style={s.legendList}>
                      {agingPieData.map((b, idx) => (
                        <View key={idx} style={s.legendRow}>
                          <View style={[s.legendSwatch, { backgroundColor: b.color }]} />
                          <Text style={s.legendName}>{b.label}</Text>
                          <Text style={s.legendVal}>{b.count} inv</Text>
                          <Text style={s.legendPct}>{b.percentage}%</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                </View>
              )}

              {/* Visual 3: Client-wise Outstanding Matrix */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <Table2 size={14} color={PBI.cobalt} />
                    <Text style={s.visualTitle}>Client Receivables Matrix</Text>
                  </View>
                  <Text style={s.visualHint}>{clientWiseList.length} Clients</Text>
                </View>

                {clientWiseList.length === 0 ? (
                  <Text style={s.emptyText}>No clients have outstanding balances.</Text>
                ) : (
                  <View style={s.matrixTable}>
                    <View style={s.matrixHeaderRow}>
                      <Text style={[s.matrixTh, { flex: 1.8 }]}>Client Organization</Text>
                      <Text style={[s.matrixTh, { width: 54, textAlign: 'center' }]}>Inv</Text>
                      <Text style={[s.matrixTh, { flex: 1.3, textAlign: 'right' }]}>Balance</Text>
                    </View>

                    {clientWiseList.map((cl, idx) => {
                      const barPct = Math.round((cl.totalOutstanding / maxClientAmt) * 100);
                      const hasOverdue = cl.overdueCount > 0;
                      return (
                        <View
                          key={idx}
                          style={[s.matrixRow, idx % 2 === 1 && { backgroundColor: PBI.rowAlt }]}
                        >
                          <View style={{ flex: 1.8, paddingRight: 8 }}>
                            <Text style={s.matrixOrg} numberOfLines={1}>
                              {cl.organizationName}
                            </Text>
                            <Text style={s.matrixSub} numberOfLines={1}>
                              {cl.clientName || '—'}
                            </Text>
                          </View>

                          <View style={{ width: 54, alignItems: 'center' }}>
                            <Text style={s.matrixCount}>{cl.invoicesCount}</Text>
                            {hasOverdue && (
                              <Text style={s.overdueMini}>{cl.overdueCount} late</Text>
                            )}
                          </View>

                          <View style={{ flex: 1.3, alignItems: 'flex-end' }}>
                            <Text
                              style={[
                                s.matrixAmt,
                                hasOverdue && { color: PBI.redText },
                              ]}
                            >
                              ₹{cl.totalOutstanding.toLocaleString('en-IN')}
                            </Text>
                            <View style={s.dataBarTrack}>
                              <View
                                style={[
                                  s.dataBarFill,
                                  {
                                    width: `${Math.max(barPct, cl.totalOutstanding > 0 ? 4 : 0)}%`,
                                    backgroundColor: hasOverdue ? PBI.coral : PBI.teal,
                                  },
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

              {/* Visual 4: Actionable Invoices Table (Slicer-driven) */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <FileWarning size={14} color={PBI.coral} />
                    <Text style={s.visualTitle}>
                      Invoices Detail ({activeFilter.toUpperCase()})
                    </Text>
                  </View>
                  <Text style={s.visualHint}>{filteredInvoices.length} rows</Text>
                </View>

                {filteredInvoices.length === 0 ? (
                  <View style={s.allClearWrap}>
                    <CheckCircle2 size={28} color={PBI.greenText} />
                    <Text style={s.allClearText}>
                      No {activeFilter === 'all' ? 'overdue or partial' : activeFilter} invoices found.
                    </Text>
                  </View>
                ) : (
                  <View style={s.matrixTable}>
                    <View style={s.matrixHeaderRow}>
                      <Text style={[s.matrixTh, { flex: 1.8 }]}>Invoice / Client</Text>
                      <Text style={[s.matrixTh, { width: 74, textAlign: 'center' }]}>Status</Text>
                      <Text style={[s.matrixTh, { flex: 1.1, textAlign: 'right' }]}>Due</Text>
                    </View>

                    {filteredInvoices.map((inv, idx) => (
                      <TouchableOpacity
                        key={inv._id}
                        style={[s.matrixRow, idx % 2 === 1 && { backgroundColor: PBI.rowAlt }]}
                        activeOpacity={0.7}
                        onPress={() => router.push(`/invoices/edit/${inv._id}`)}
                      >
                        <View style={{ flex: 1.8, paddingRight: 6 }}>
                          <Text style={s.matrixOrg} numberOfLines={1}>
                            {inv.clientDetails?.organizationName || 'Client'}
                          </Text>
                          <Text style={s.matrixSub} numberOfLines={1}>
                            {inv.invoiceNumber} • {inv.title}
                          </Text>
                        </View>

                        <View style={{ width: 74, alignItems: 'center' }}>
                          <View
                            style={[
                              s.statusBadge,
                              {
                                backgroundColor: inv.isOverdue ? PBI.redBg : PBI.amberBg,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                s.statusBadgeText,
                                { color: inv.isOverdue ? PBI.redText : PBI.amberText },
                              ]}
                            >
                              {inv.isOverdue ? `${inv.overdueDays}d late` : 'Partial'}
                            </Text>
                          </View>
                        </View>

                        <View style={{ flex: 1.1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={[s.matrixAmt, inv.isOverdue && { color: PBI.redText }]}>
                              ₹{inv.balanceAmount.toLocaleString('en-IN')}
                            </Text>
                            <Text style={s.matrixSub}>
                              / {formatCompact(inv.totalAmount)}
                            </Text>
                          </View>
                          <ChevronRight size={14} color={PBI.textMuted} />
                        </View>
                      </TouchableOpacity>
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
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: PBI.tile,
    borderWidth: 1,
    borderColor: PBI.border,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
    flexWrap: 'wrap',
    gap: 4,
  },
  slicerBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 4,
    backgroundColor: PBI.canvas,
  },
  slicerBtnActive: {
    backgroundColor: PBI.navy,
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
    marginLeft: 2,
  },

  loaderWrap: { paddingVertical: 60, alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 12.5, color: PBI.textSub },

  // KPI Grid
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

  chartBox: {
    paddingTop: 10,
    paddingRight: 8,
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
  bucketStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: PBI.divider,
    paddingTop: 10,
    marginTop: 10,
  },
  bucketPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bucketText: {
    fontSize: 11,
    color: PBI.textSub,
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
    fontSize: 11.5,
    fontWeight: '600',
    color: PBI.textSub,
  },
  legendPct: {
    fontSize: 11.5,
    fontWeight: '700',
    color: PBI.text,
    width: 42,
    textAlign: 'right',
  },

  // Matrix Table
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
    fontWeight: '700',
    color: PBI.text,
  },
  overdueMini: {
    fontSize: 9.5,
    fontWeight: '700',
    color: PBI.redText,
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
  },
  matrixPct: {
    fontSize: 10,
    color: PBI.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  allClearWrap: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  allClearText: {
    fontSize: 12.5,
    color: PBI.greenText,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 12.5,
    color: PBI.textMuted,
    textAlign: 'center',
    paddingVertical: 18,
  },
});
