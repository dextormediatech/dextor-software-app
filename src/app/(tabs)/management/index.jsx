import React from 'react';
import { Redirect } from 'expo-router';

export default function ManagementIndex() {
  return <Redirect href="/(tabs)/management/employees" />;
}
