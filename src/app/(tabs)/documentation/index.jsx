import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { getUser } from '@/utils/storage';
import { getFirstAllowedRoute } from '@/constants/rbac';

const DOC_ROUTES = [
  { permKey: 'documentation_quotations', route: '/(tabs)/documentation/quotations' },
  { permKey: 'documentation_invoice', route: '/(tabs)/documentation/invoice' },
  { permKey: 'documentation_receipts', route: '/(tabs)/documentation/receipts' },
  { permKey: 'documentation_memorandums', route: '/(tabs)/documentation/memorandums' },
];

export default function DocumentationIndex() {
  const [target, setTarget] = useState(null);

  useEffect(() => {
    getUser().then((u) => {
      setTarget(getFirstAllowedRoute(u, DOC_ROUTES));
    });
  }, []);

  if (!target) return null;
  return <Redirect href={target} />;
}
