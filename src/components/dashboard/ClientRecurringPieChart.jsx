import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Repeat, Briefcase } from 'lucide-react-native';
import { C } from '@/constants/appTheme';

function formatCompact(amount) {
  const num = Number(amount) || 0;
  if (num >= 100000) return `₹ ${(num / 100000).toFixed(2).replace(/\.?0+$/, '')}L`;
  if (num >= 1000) return `₹ ${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹ ${num.toLocaleString('en-IN')}`;
}

export default function ClientRecurringPieChart({ clients = [] }) {
  const stats = useMemo(() => {
    const total = clients.length;
    const recurringList = clients.filter((c) => Boolean(c.isRecurringService));
    const oneTimeList = clients.filter((c) => !c.isRecurringService);

    const recurringCount = recurringList.length;
    const oneTimeCount = oneTimeList.length;

    const recurringPct = total > 0 ? Math.round((recurringCount / total) * 100) : 0;
    const oneTimePct = total > 0 ? 100 - recurringPct : 0;

    const recurringRev = recurringList.reduce((sum, c) => sum + (Number(c.projectAmount) || 0), 0);
    const oneTimeRev = oneTimeList.reduce((sum, c) => sum + (Number(c.projectAmount) || 0), 0);

    const pieData = [];
    if (recurringCount > 0) {
      pieData.push({
        value: recurringCount,
        color: C.caramel,
        text: `${recurringPct}%`,
      });
    }
    if (oneTimeCount > 0) {
      pieData.push({
        value: oneTimeCount,
        color: C.coral,
        text: `${oneTimePct}%`,
      });
    }

    return {
      total,
      recurringCount,
      oneTimeCount,
      recurringPct,
      oneTimePct,
      recurringRev,
      oneTimeRev,
      pieData,
    };
  }, [clients]);

  return (
    <Animated.View entering={FadeInDown.delay(280).duration(450)} style={s.card}>
      <View style={s.header}>
        <View>
          <Text style={s.title}>Client Engagement Split</Text>
          <Text style={s.subtitle}>Breakdown by recurring vs. one-time service</Text>
        </View>
        <View style={s.totalPill}>
          <Text style={s.totalPillText}>{stats.total} Total</Text>
        </View>
      </View>

      {stats.total === 0 ? (
        <View style={s.emptyWrap}>
          <PieChart
            donut
            radius={52}
            innerRadius={34}
            innerCircleColor={C.card}
            data={[{ value: 1, color: C.border }]}
            centerLabelComponent={() => (
              <Text style={s.emptyCenter}>0</Text>
            )}
          />
          <Text style={s.emptyText}>
            Onboard a client to view your recurring vs. one-time portfolio breakdown.
          </Text>
        </View>
      ) : (
        <View style={s.chartRow}>
          <View style={s.pieWrap}>
            <PieChart
              donut
              focusOnPress
              radius={68}
              innerRadius={44}
              innerCircleColor={C.card}
              data={stats.pieData}
              centerLabelComponent={() => (
                <View style={s.centerLabel}>
                  <Text style={s.centerCount}>{stats.total}</Text>
                  <Text style={s.centerSub}>Clients</Text>
                </View>
              )}
            />
          </View>

          <View style={s.legendCol}>
            <View style={s.legendCard}>
              <View style={s.legendTop}>
                <View style={[s.dot, { backgroundColor: C.caramel }]} />
                <Repeat size={12} color={C.caramelText} />
                <Text style={s.legendTitle}>Recurring</Text>
              </View>
              <View style={s.legendBottom}>
                <Text style={s.legendVal}>
                  {stats.recurringCount}{' '}
                  <Text style={s.legendPct}>({stats.recurringPct}%)</Text>
                </Text>
                <Text style={s.legendRev}>{formatCompact(stats.recurringRev)}</Text>
              </View>
            </View>

            <View style={s.legendCard}>
              <View style={s.legendTop}>
                <View style={[s.dot, { backgroundColor: C.coral }]} />
                <Briefcase size={12} color={C.coralText} />
                <Text style={s.legendTitle}>One-Time</Text>
              </View>
              <View style={s.legendBottom}>
                <Text style={s.legendVal}>
                  {stats.oneTimeCount}{' '}
                  <Text style={s.legendPct}>({stats.oneTimePct}%)</Text>
                </Text>
                <Text style={s.legendRev}>{formatCompact(stats.oneTimeRev)}</Text>
              </View>
            </View>
          </View>
        </View>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
    marginTop: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
  },
  title: {
    fontFamily: 'Outfit-Bold',
    fontSize: 16.5,
    color: C.text,
  },
  subtitle: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textSub,
    marginTop: 2,
  },
  totalPill: {
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  totalPillText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11.5,
    color: C.caramelText,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },
  emptyCenter: {
    fontFamily: 'Outfit-Bold',
    fontSize: 18,
    color: C.textMuted,
  },
  emptyText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.textSub,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 18,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  pieWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCount: {
    fontFamily: 'Outfit-Bold',
    fontSize: 22,
    color: C.text,
    lineHeight: 26,
  },
  centerSub: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11,
    color: C.textSub,
  },
  legendCol: {
    flex: 1,
    gap: 10,
  },
  legendCard: {
    backgroundColor: C.inputBg,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  legendTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendTitle: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12.5,
    color: C.text,
  },
  legendBottom: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 6,
  },
  legendVal: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15,
    color: C.text,
  },
  legendPct: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textSub,
  },
  legendRev: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 11.5,
    color: C.caramelText,
  },
});
