import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { GameProvider } from '../game/GameContext';
import { colors } from '../theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <GameProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" />
          {/* Während einer Runde kein Zurück-Wischen, damit niemand aus Versehen abbricht. */}
          <Stack.Screen name="cards" options={{ gestureEnabled: false, animation: 'slide_from_bottom' }} />
          <Stack.Screen name="reveal" options={{ gestureEnabled: false, animation: 'fade' }} />
        </Stack>
      </GameProvider>
    </GestureHandlerRootView>
  );
}
