import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { BarChart3, Award } from 'lucide-react-native';
import { C } from '@/constants/appTheme';

function formatCompact(amount) {
  const num = Number(amount) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `₹${num.toLocaleString('en-IN')}`;
}

function shortenLabel(name) {
  if (!name) return 'Other';
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return words.map((w) => w.slice(0, 4)).join(' ');
  }
  return name.length > 9 ? `${name.slice(0, 8)}…` : name;
}

export default function ServiceSalesBarChart({ clients = [] }) {
  const { width } = useWindowDimensions();
  const [sortBy, setSortBy] = useState('count'); // 'count' | 'revenue'

  const { barData, topService, maxValue } = useMemo(() => {
    const map = new Map();

    for (const c of clients) {
      const name = (c.clientService || 'Other').trim();
      if (!map.has(name)) {
        map.set(name, { name, count: 0, revenue: 0 });
      }
      const entry = map.get(name);
      entry.count += 1;
      entry.revenue += Number(c.projectAmount) || 0;
    }

    const sorted = Array.from(map.values()).sort((a, b) => {
      if (sortBy === 'revenue') {
        return b.revenue - a.revenue || b.count - a.count;
      }
      return b.count - a.count || b.revenue - a.revenue;
    });

    const bars = sorted.map((item, idx) => {
      const val = sortBy === 'revenue' ? item.revenue : item.count;
      const color = idx === 0 ? C.coral : idx === 1 ? C.caramel : C.slate;
      return {
        value: val,
        label: shortenLabel(item.name),
        frontColor: color,
        topLabelComponent: () => (
          <Text style={[s.topLabel, idx === 0 && { color: C.coralText, fontFamily: 'Outfit-Bold' }]}>
            {sortBy === 'revenue' ? formatCompact(item.revenue) : item.count}
          </Text>
        ),
      };
    });

    const maxV = sorted.reduce(
      (m, item) => Math.max(m, sortBy === 'revenue' ? item.revenue : item.count),
      1
    );

    return {
      barData: bars,
      topService: sorted[0] || null,
      maxValue: maxV,
    };
  }, [clients, sortBy]);

  const chartWidth = Math.min(width - 96, 540);

  return (
    <Animated.View entering={FadeInDown.delay(340).duration(450)} style={s.card}>
      {/* Header */}
      <View style={s.header}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <BarChart3 size={16} color={C.caramelText} />
            <Text style={s.title}>Top Selling Services</Text>
          </View>
          <Text style={s.subtitle}>
            Primary services ranked by {sortBy === 'count' ? 'client volume' : 'project revenue'}
          </Text>
        </View>

        <View style={s.toggleWrap}>
          <TouchableOpacity
            style={[s.toggleBtn, sortBy === 'count' && s.toggleBtnActive]}
            onPress={() => setSortBy('count')}
            activeOpacity={0.75}
          >
            <Text style={[s.toggleText, sortBy === 'count' && s.toggleTextActive]}>
              Clients
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.toggleBtn, sortBy === 'revenue' && s.toggleBtnActive]}
            onPress={() => setSortBy('revenue')}
            activeOpacity={0.75}
          >
            <Text style={[s.toggleText, sortBy === 'revenue' && s.toggleTextActive]}>
              Revenue
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {barData.length === 0 ? (
        <View style={s.emptyWrap}>
          <Text style={s.emptyText}>
            No service data yet. Onboard clients to see which primary service sells most.
          </Text>
        </View>
      ) : (
        <View>
          <View style={s.chartWrap}>
            <BarChart
              data={barData}
              width={chartWidth}
              height={165}
              barWidth={34}
              spacing={24}
              initialSpacing={14}
              roundedTop
              roundedBottom
              isAnimated
              animationDuration={500}
              noOfSections={4}
              maxValue={Math.ceil(maxValue * 1.18)}
              yAxisThickness={0}
              xAxisThickness={1}
              xAxisColor={C.border}
              rulesColor={C.borderLight}
              rulesType="dashed"
              hideYAxisText={sortBy === 'revenue'}
              yAxisLabelWidth={sortBy === 'revenue' ? 0 : 28}
              yAxisTextStyle={s.yAxisText}
              xAxisLabelTextStyle={s.xAxisText}
            />
          </View>

          {topService ? (
            <View style={s.insightBox}>
              <View style={s.topBadge}>
                <Award size={11} color={C.coralText} style={{ marginRight: 3 }} />
                <Text style={s.topBadgeText}>Top Seller</Text>
              </View>
              <Text style={s.insightText}>
                <Text style={s.insightHighlight}>{topService.name}</Text> leads with{' '}
                <Text style={s.insightBold}>
                  {topService.count} {topService.count === 1 ? 'client' : 'clients'}
                </Text>{' '}
                ({formatCompact(topService.revenue)}).
              </Text>
            </View>
          ) : null}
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
    marginTop: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  toggleWrap: {
    flexDirection: 'row',
    backgroundColor: C.inputBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    padding: 2,
    gap: 2,
  },
  toggleBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  toggleBtnActive: {
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
  },
  toggleText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 11,
    color: C.textSub,
  },
  toggleTextActive: {
    fontFamily: 'Outfit-SemiBold',
    color: C.caramelText,
  },
  emptyWrap: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12.5,
    color: C.textSub,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 18,
  },
  chartWrap: {
    paddingTop: 10,
    paddingBottom: 6,
    overflow: 'hidden',
  },
  topLabel: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10.5,
    color: C.textSub,
    marginBottom: 4,
  },
  yAxisText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 10.5,
    color: C.textMuted,
  },
  xAxisText: {
    fontFamily: 'Outfit-Medium',
    fontSize: 10,
    color: C.textSub,
  },
  insightBox: {
    marginTop: 12,
    backgroundColor: C.caramelBg,
    borderWidth: 1,
    borderColor: C.caramelBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: C.coralBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  topBadgeText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 10.5,
    color: C.coralText,
  },
  insightText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.caramelText,
    lineHeight: 17,
  },
  insightHighlight: {
    fontFamily: 'Outfit-Bold',
    color: C.text,
  },
  insightBold: {
    fontFamily: 'Outfit-SemiBold',
    color: C.text,
  },
});
