import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { CalendarClock, Plus, ChevronRight } from 'lucide-react-native';
import { C, formatDisplayDate } from '@/constants/appTheme';

const isPastDate = (dateVal) => {
  if (!dateVal) return false;
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  return d < startOfToday;
};

export default function LatestPipelinesCard({ pipelines = [] }) {
  // Present pipelines first (earliest scheduled date first), then past pipelines
  const sorted = [...pipelines].sort((a, b) => {
    const aPast = isPastDate(a.date);
    const bPast = isPastDate(b.date);
    if (!aPast && bPast) return -1;
    if (aPast && !bPast) return 1;
    const aTime = new Date(a.date).getTime() || 0;
    const bTime = new Date(b.date).getTime() || 0;
    return aPast ? bTime - aTime : aTime - bTime;
  });

  const latestFive = sorted.slice(0, 5);

  return (
    <View style={s.card}>
      <View style={s.header}>
        <View style={s.titleRow}>
          <View style={s.iconCircle}>
            <CalendarClock size={16} color={C.caramelText} />
          </View>
          <View>
            <Text style={s.title}>Upcoming Pipelines</Text>
            <Text style={s.subtitle}>Latest 5 scheduled pipelines</Text>
          </View>
        </View>

        <View style={s.headerActions}>
          <TouchableOpacity
            style={s.addBtn}
            onPress={() => router.push('/pipelines/pipeline-form')}
            activeOpacity={0.8}
          >
            <Plus size={13} color="#FFFFFF" strokeWidth={2.5} />
            <Text style={s.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      {latestFive.length === 0 ? (
        <TouchableOpacity
          style={s.emptyBox}
          onPress={() => router.push('/pipelines/pipeline-form')}
          activeOpacity={0.8}
        >
          <Text style={s.emptyTitle}>No stacked pipelines yet</Text>
          <Text style={s.emptySub}>Tap to schedule a meeting &amp; reminder</Text>
        </TouchableOpacity>
      ) : (
        <View style={s.list}>
          {latestFive.map((item) => {
            const past = isPastDate(item.date);
            return (
              <TouchableOpacity
                key={item._id}
                style={[s.row, past && s.rowPast]}
                onPress={() =>
                  router.push({
                    pathname: '/pipelines/pipeline-form',
                    params: { id: item._id },
                  })
                }
                activeOpacity={0.75}
              >
                <View style={s.rowContent}>
                  <Text
                    style={[s.occasion, past && s.occasionPast]}
                    numberOfLines={2}
                  >
                    {item.occasion}
                  </Text>
                  <View style={s.metaRow}>
                    <View style={s.datePill}>
                      <Text style={s.dateText}>{formatDisplayDate(item.date)}</Text>
                    </View>
                    <View
                      style={[
                        s.categoryPill,
                        { backgroundColor: past ? C.slateBg : C.caramelBg },
                      ]}
                    >
                      <Text
                        style={[
                          s.categoryText,
                          { color: past ? C.slateText : C.caramelText },
                        ]}
                      >
                        {past ? 'Inactive' : 'Active'}
                      </Text>
                    </View>
                    {item.clientOrganization ? (
                      <Text style={s.orgText} numberOfLines={1}>
                        {item.clientOrganization}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <TouchableOpacity
        style={s.footerLink}
        onPress={() => router.push('/pipelines')}
        activeOpacity={0.75}
      >
        <Text style={s.footerLinkText}>View All Pipelines</Text>
        <ChevronRight size={15} color={C.caramelText} />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginTop: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.caramelBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Outfit-Bold',
    fontSize: 15,
    color: C.text,
  },
  subtitle: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textSub,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.caramelDark,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  addBtnText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12,
    color: '#FFFFFF',
  },
  emptyBox: {
    backgroundColor: C.inputBg,
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13.5,
    color: C.text,
  },
  emptySub: {
    fontFamily: 'Outfit-Regular',
    fontSize: 12,
    color: C.textSub,
    marginTop: 3,
  },
  list: {
    gap: 10,
  },
  row: {
    backgroundColor: C.inputBg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  rowPast: {
    opacity: 0.75,
  },
  rowContent: {
    gap: 6,
  },
  occasion: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13.5,
    color: C.text,
    lineHeight: 18,
  },
  occasionPast: {
    color: C.textSub,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  datePill: {
    backgroundColor: C.caramelBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dateText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 11,
    color: C.caramelText,
  },
  categoryPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryText: {
    fontFamily: 'Outfit-Bold',
    fontSize: 10.5,
  },
  orgText: {
    fontFamily: 'Outfit-Regular',
    fontSize: 11.5,
    color: C.textSub,
    flex: 1,
  },
  footerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.border,
  },
  footerLinkText: {
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
    color: C.caramelText,
  },
});
