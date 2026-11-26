import React from 'react';
import { Tabs } from 'expo-router';
import { FileSpreadsheet, Receipt, FileCheck2, ScrollText } from 'lucide-react-native';
import NestedBottomTabBar from '@/components/ui/NestedBottomTabBar';

export default function DocumentationLayout() {
  return (
    <Tabs
      initialRouteName="quotations"
      screenOptions={{ headerShown: false, animation: 'shift' }}
      tabBar={(props) => <NestedBottomTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen
        name="quotations"
        options={{
          title: 'Quotation',
          tabBarIcon: ({ color, focused }) => (
            <FileSpreadsheet size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="invoice"
        options={{
          title: 'Invoice',
          tabBarIcon: ({ color, focused }) => (
            <Receipt size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="receipts"
        options={{
          title: 'Receipts',
          tabBarIcon: ({ color, focused }) => (
            <FileCheck2 size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="memorandums"
        options={{
          title: 'Memo',
          tabBarIcon: ({ color, focused }) => (
            <ScrollText size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
    </Tabs>
  );
}
