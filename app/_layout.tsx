import { Stack } from 'expo-router';
import { useEffect } from 'react';
import '../global.css';
import { initializeDatabase } from '../db';
import { WatchProvider } from '../context/WatchContext';
import { colors } from '../theme/colors';

export default function RootLayout() {
  useEffect(() => {
    initializeDatabase().catch(() => undefined);
  }, []);

  return (
    <WatchProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.groupedBackground },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="add-watch"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            contentStyle: {
              backgroundColor: colors.systemBackground,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              overflow: 'hidden',
            },
          }}
        />
      </Stack>
    </WatchProvider>
  );
}
