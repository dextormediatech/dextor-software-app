import React, { useState, useCallback } from 'react';
import { ScrollView, View, RefreshControl, StatusBar, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { C } from '@/constants/appTheme';
import { ENDPOINTS } from '@/constants/api';
import { authFetch } from '@/utils/authFetch';
import PageHeader from '@/components/ui/PageHeader';
import ServiceSalesBarChart from '@/components/dashboard/ServiceSalesBarChart';

export default function SalesReportScreen() {
  const [clients, setClients] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await authFetch(ENDPOINTS.GET_CLIENTS);
      if (res.status === 404) {
        setClients([]);
        return;
      }
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setClients(data.data);
      }
    } catch {
      // Keep last known data
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  return (
    <View style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />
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
            colors={[C.caramel]}
            tintColor={C.caramel}
          />
        }
      >
        <PageHeader
          navTitle="Reports"
          heading="Sales Report"
          subtitle="Primary service demand & project revenue breakdown"
        />
        <View style={s.container}>
          <ServiceSalesBarChart clients={clients} />
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  content: { paddingBottom: 32 },
  container: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingHorizontal: 18 },
});
