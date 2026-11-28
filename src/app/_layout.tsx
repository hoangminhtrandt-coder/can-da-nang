import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WeighingProvider } from '@/context/WeighingContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <WeighingProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
          }}
        />
      </WeighingProvider>
    </SafeAreaProvider>
  );
}
