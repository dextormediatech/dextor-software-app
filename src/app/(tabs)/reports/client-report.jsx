import React, { useState, useCallback, useMemo } from 'react';
import {
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  RefreshControl,
  StatusBar,
  StyleSheet,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { BarChart } from 'react-native-gifted-charts';
import {
  Search,
  RefreshCw,
  BarChart3,
  Table2,
  X,
} from 'lucide-react-native';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import { getCached, setCached } from '@/utils/cache';
import PageHeader from '@/components/ui/PageHeader';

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
  greenText: '#107C10',
  greenBg: '#DFF6DD',
  redText: '#A80000',
  rowAlt: '#FAF9F8',
};

function formatCompact(amount) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2).replace(/\.?0+$/, '')}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2).replace(/\.?0+$/, '')}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${sign}₹${abs.toLocaleString('en-IN')}`;
}

function shortOrg(name) {
  if (!name) return 'Client';
  return name.length > 10 ? `${name.slice(0, 9)}…` : name;
}

export default function ClientPerformanceReportScreen() {
  const { width } = useWindowDimensions();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const loadData = useCallback(async () => {
    const cached = await getCached('report_clients');
    if (cached) {
      setData(cached);
      setLoading(false);
    }
    try {
      const res = await authFetch(ENDPOINTS.GET_CLIENT_REPORT);
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        setCached('report_clients', json.data);
      }
    } catch (err) {
      console.error('Error fetching client report:', err);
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
    totalClients: 0,
    totalCombinedRevenue: 0,
    totalReceiptRevenue: 0,
    totalProjectPaid: 0,
    totalBillsMargin: 0,
    totalProjects: 0,
  };

  const allClients = data?.clients || [];

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allClients;
    return allClients.filter(
      (c) =>
        (c.organizationName || '').toLowerCase().includes(q) ||
        (c.clientName || '').toLowerCase().includes(q)
    );
  }, [allClients, search]);

  const topChartClients = useMemo(() => {
    return filteredClients.filter((c) => c.totalGeneratedRevenue > 0).slice(0, 8);
  }, [filteredClients]);

  const maxRev = useMemo(
    () => Math.max(...allClients.map((c) => c.totalGeneratedRevenue || 0), 1),
    [allClients]
  );

  const barData = useMemo(() => {
    return topChartClients.map((c, idx) => ({
      value: c.totalGeneratedRevenue,
      label: shortOrg(c.organizationName),
      frontColor: idx === 0 ? PBI.cobalt : PBI.teal,
      topLabelComponent: () => (
        <Text style={s.barTopLabel}>{formatCompact(c.totalGeneratedRevenue)}</Text>
      ),
    }));
  }, [topChartClients]);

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
          navTitle="Client Report"
          heading="Client Value Report"
          subtitle="Revenue Generated From Each Client"
        />

        <View style={s.container}>
          {/* Power BI Search Slicer Bar */}
          <View style={s.slicerBar}>
            <Search size={14} color={PBI.textSub} />
            <TextInput
              style={s.slicerInput}
              placeholder="Filter by client organization or contact..."
              placeholderTextColor={PBI.textMuted}
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
                <X size={14} color={PBI.textMuted} />
              </TouchableOpacity>
            )}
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

          {loading && !data ? (
            <View style={s.loaderWrap}>
              <ActivityIndicator size="large" color={PBI.teal} />
              <Text style={s.loadingText}>Loading client performance dataset...</Text>
            </View>
          ) : (
            <>
              {/* 2x2 Power BI KPI Grid */}
              <View style={s.kpiGrid}>
                <View style={[s.kpiCard, { borderTopColor: PBI.teal }]}>
                  <Text style={s.kpiTitle}>TOTAL CLIENT REVENUE</Text>
                  <Text style={s.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                    ₹{summary.totalCombinedRevenue.toLocaleString('en-IN')}
                  </Text>
                  <Text style={s.kpiFoot}>Receipts + Proj + Margin</Text>
                </View>

                <View style={[s.kpiCard, { borderTopColor: PBI.cobalt }]}>
                  <Text style={s.kpiTitle}>RECEIPTS + PROJ PAID</Text>
                  <Text style={s.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
                    ₹{(summary.totalReceiptRevenue + summary.totalProjectPaid).toLocaleString('en-IN')}
                  </Text>
                  <Text style={s.kpiFoot}>
                    Rec: {formatCompact(summary.totalReceiptRevenue)} • Proj: {formatCompact(summary.totalProjectPaid)}
                  </Text>
                </View>

                <View style={[s.kpiCard, { borderTopColor: PBI.greenText }]}>
                  <Text style={s.kpiTitle}>3RD PARTY MARGIN</Text>
                  <Text
                    style={[
                      s.kpiValue,
                      { color: summary.totalBillsMargin >= 0 ? PBI.greenText : PBI.redText },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {summary.totalBillsMargin >= 0 ? '+' : ''}₹
                    {summary.totalBillsMargin.toLocaleString('en-IN')}
                  </Text>
                  <Text style={s.kpiFoot}>Vendor bill margins</Text>
                </View>

                <View style={[s.kpiCard, { borderTopColor: PBI.amber }]}>
                  <Text style={s.kpiTitle}>TOTAL PROJECTS</Text>
                  <Text style={s.kpiValue}>{summary.totalProjects}</Text>
                  <Text style={s.kpiFoot}>Across {summary.totalClients} clients</Text>
                </View>
              </View>

              {/* Visual 1: Top Revenue Generating Clients Bar Chart */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <BarChart3 size={14} color={PBI.teal} />
                    <Text style={s.visualTitle}>Top Revenue by Client</Text>
                  </View>
                  <Text style={s.visualHint}>Top {topChartClients.length}</Text>
                </View>

                {barData.length === 0 ? (
                  <Text style={s.emptyText}>No client revenue recorded yet.</Text>
                ) : (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={s.chartBox}>
                      <BarChart
                        data={barData}
                        width={Math.max(chartWidth, barData.length * 52)}
                        height={170}
                        barWidth={26}
                        spacing={22}
                        initialSpacing={14}
                        noOfSections={4}
                        maxValue={Math.ceil(maxRev * 1.2)}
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

              {/* Visual 2: Power BI Client Matrix Table */}
              <View style={s.visualTile}>
                <View style={s.visualHeader}>
                  <View style={s.visualTitleWrap}>
                    <Table2 size={14} color={PBI.navy} />
                    <Text style={s.visualTitle}>Client Revenue &amp; Projects Matrix</Text>
                  </View>
                  <Text style={s.visualHint}>{filteredClients.length} Clients</Text>
                </View>

                {filteredClients.length === 0 ? (
                  <Text style={s.emptyText}>No matching clients found.</Text>
                ) : (
                  <View style={s.matrixTable}>
                    <View style={s.matrixHeaderRow}>
                      <Text style={[s.matrixTh, { flex: 1.5 }]}>Client</Text>
                      <Text style={[s.matrixTh, { width: 34, textAlign: 'center' }]}>Proj</Text>
                      <Text style={[s.matrixTh, { flex: 1.1, textAlign: 'right' }]}>Rec / Proj</Text>
                      <Text style={[s.matrixTh, { flex: 0.85, textAlign: 'right' }]}>Margin</Text>
                      <Text style={[s.matrixTh, { flex: 1.1, textAlign: 'right' }]}>Total</Text>
                    </View>

                    {filteredClients.map((cl, idx) => {
                      const barPct = Math.round(
                        (Math.max(0, cl.totalGeneratedRevenue) / maxRev) * 100
                      );
                      return (
                        <View
                          key={cl.clientId || idx}
                          style={[s.matrixRow, idx % 2 === 1 && { backgroundColor: PBI.rowAlt }]}
                        >
                          <View style={{ flex: 1.5, paddingRight: 6 }}>
                            <Text style={s.matrixOrg} numberOfLines={1}>
                              {cl.organizationName}
                            </Text>
                            {cl.clientName ? (
                              <Text style={s.matrixSub} numberOfLines={1}>
                                {cl.clientName}
                              </Text>
                            ) : null}
                          </View>

                          <View style={{ width: 34, alignItems: 'center' }}>
                            <View style={s.projBadge}>
                              <Text style={s.projBadgeText}>{cl.projectsCount}</Text>
                            </View>
                          </View>

                          <View style={{ flex: 1.1, alignItems: 'flex-end', paddingRight: 4 }}>
                            <Text style={s.matrixNum}>
                              {formatCompact(cl.receiptRevenue + (cl.projectPaid || 0))}
                            </Text>
                            {(cl.projectPaid || 0) > 0 ? (
                              <Text style={s.matrixSub}>
                                P:{formatCompact(cl.projectPaid)}
                              </Text>
                            ) : null}
                          </View>

                          <Text
                            style={[
                              s.matrixNum,
                              {
                                flex: 0.85,
                                textAlign: 'right',
                                color:
                                  cl.billsMargin > 0
                                    ? PBI.greenText
                                    : cl.billsMargin < 0
                                    ? PBI.redText
                                    : PBI.textMuted,
                              },
                            ]}
                          >
                            {cl.billsMargin > 0 ? `+${formatCompact(cl.billsMargin)}` : formatCompact(cl.billsMargin)}
                          </Text>

                          <View style={{ flex: 1.1, alignItems: 'flex-end' }}>
                            <Text style={s.matrixAmt}>
                              {formatCompact(cl.totalGeneratedRevenue)}
                            </Text>
                            <View style={s.dataBarTrack}>
                              <View
                                style={[
                                  s.dataBarFill,
                                  {
                                    width: `${Math.max(
                                      barPct,
                                      cl.totalGeneratedRevenue > 0 ? 4 : 0
                                    )}%`,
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

  slicerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PBI.tile,
    borderWidth: 1,
    borderColor: PBI.border,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  slicerInput: {
    flex: 1,
    fontSize: 12.5,
    color: PBI.text,
    paddingVertical: 0,
  },
  refreshBtn: {
    padding: 6,
    borderRadius: 4,
    backgroundColor: PBI.canvas,
  },

  loaderWrap: { paddingVertical: 60, alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 12.5, color: PBI.textSub },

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
    fontSize: 10,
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
    fontSize: 12,
    fontWeight: '700',
    color: PBI.text,
  },
  matrixSub: {
    fontSize: 10,
    color: PBI.textMuted,
    marginTop: 1,
  },
  projBadge: {
    backgroundColor: PBI.canvas,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: PBI.border,
  },
  projBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: PBI.navy,
  },
  matrixNum: {
    fontSize: 11,
    fontWeight: '600',
    color: PBI.textSub,
    paddingRight: 4,
  },
  matrixAmt: {
    fontSize: 12,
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
    fontSize: 9.5,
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
