import React from 'react';
import { router } from 'expo-router';
import DextorSplashScreen from '@/components/DextorSplashScreen';
import { getAccessToken, getUser } from '@/utils/storage';

export default function IndexScreen() {
  const handleSplashFinish = async () => {
    try {
      const token = await getAccessToken();
      const user = await getUser();

      if (token && user) {
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)/login');
      }
    } catch {
      router.replace('/(auth)/login');
    }
  };

  return <DextorSplashScreen onFinish={handleSplashFinish} />;
}
