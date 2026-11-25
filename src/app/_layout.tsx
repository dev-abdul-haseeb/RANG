// Root navigator: a stack of Home → Game → History screens with a dark theme.
// Also provides a friendly error screen so an unexpected crash never leaves a
// blank app, and hides the splash screen once the first screen is mounted.
import { ErrorBoundaryProps, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import GameButton from '../components/GameButton';
import { colors } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.error}>
      <Text style={styles.errorIcon}>♠</Text>
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorText}>{error.message}</Text>
      <GameButton label="Try again" onPress={retry} style={{ marginTop: 20 }} />
    </View>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Rang' }} />
        <Stack.Screen name="game" options={{ title: 'Rang · Game', gestureEnabled: false }} />
        <Stack.Screen name="history" options={{ title: 'Rang · History', animation: 'slide_from_right' }} />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  error: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorIcon: { fontSize: 48, color: colors.gold },
  errorTitle: { color: colors.text, fontSize: 22, fontWeight: '900', marginTop: 8 },
  errorText: { color: colors.textDim, textAlign: 'center', marginTop: 6 },
});
