import '@/lib/polyfills';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { EnvBanner } from '@/components/EnvBanner';
import { useColorScheme } from '@/components/useColorScheme';
import LoginScreen from './login';
import { AuthProvider, useAuth } from '@/lib/auth';
import { startOutboxReplay } from '@/lib/outbox';
import { SubscriptionProvider } from '@/lib/subscription';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { initialRouteName: '(tabs)' };

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

export default function RootLayout() {
  // No custom fonts to wait for: hide the splash once the root has mounted. The
  // auth spinner in RootLayoutNav covers the session restore that follows.
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SubscriptionProvider>
          <RootLayoutNav />
        </SubscriptionProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootLayoutNav() {
  const scheme = useColorScheme();
  const { session, loading } = useAuth();

  // Replay habit logs captured offline once signed in: now, on every return to the
  // foreground, and periodically while foregrounded (lib/outbox.ts).
  useEffect(() => {
    if (!session) return;
    return startOutboxReplay(() => queryClient.invalidateQueries({ queryKey: ['habit'] }));
  }, [session]);

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <EnvBanner />
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" />
        </View>
      ) : !session ? (
        <LoginScreen />
      ) : (
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="paywall" options={{ presentation: 'modal', title: 'ComeBack Pro' }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack>
      )}
    </ThemeProvider>
  );
}
