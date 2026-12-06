import React, { useEffect, useState } from 'react';
import { Tabs } from 'expo-router';
import { FileSpreadsheet, Receipt, FileCheck2, ScrollText } from 'lucide-react-native';
import NestedBottomTabBar from '@/components/ui/NestedBottomTabBar';
import { getUser } from '@/utils/storage';
import { hasPageAccess } from '@/constants/rbac';

export default function DocumentationLayout() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getUser().then((u) => {
      if (u) setUser(u);
    });
  }, []);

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
          href: !user || hasPageAccess(user, 'documentation_quotations') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <FileSpreadsheet size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="invoice"
        options={{
          title: 'Invoice',
          href: !user || hasPageAccess(user, 'documentation_invoice') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <Receipt size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="receipts"
        options={{
          title: 'Receipts',
          href: !user || hasPageAccess(user, 'documentation_receipts') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <FileCheck2 size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
      <Tabs.Screen
        name="memorandums"
        options={{
          title: 'Memo',
          href: !user || hasPageAccess(user, 'documentation_memorandums') ? undefined : null,
          tabBarIcon: ({ color, focused }) => (
            <ScrollText size={20} color={color} strokeWidth={focused ? 2.2 : 1.7} />
          ),
        }}
      />
    </Tabs>
  );
}
