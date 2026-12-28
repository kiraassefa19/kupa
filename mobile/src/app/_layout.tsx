import { NotoSansEthiopic_700Bold } from '@expo-google-fonts/noto-sans-ethiopic';
import { PlusJakartaSans_500Medium, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Loading } from '../components/ui';
import { AuthProvider, useAuth } from '../lib/auth';
import { colors } from '../theme';

// Signed-out visitors start on Welcome.
export const unstable_settings = { initialRouteName: 'welcome' };

function Routes() {
  const { status } = useAuth();
  if (status === 'loading') return <Loading />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={status === 'signedIn'}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="equb/new" />
        <Stack.Screen name="equb/[id]/index" />
        <Stack.Screen name="equb/[id]/pay" />
        <Stack.Screen name="equb/[id]/manage" />
        <Stack.Screen name="equb/[id]/draw" />
        <Stack.Screen name="join" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'signedOut'}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="telegram" />
        <Stack.Screen name="invite" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'needsPin'}>
        <Stack.Screen name="set-pin" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'locked'}>
        <Stack.Screen name="unlock" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_500Medium, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, NotoSansEthiopic_700Bold,
  });
  // If a font fails to load, carry on with the system font.
  if (!fontsLoaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="auto" />
        <Routes />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
