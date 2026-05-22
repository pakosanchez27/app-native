import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack
        screenOptions={{
          headerShown: false,
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="pasaporte" />
        <Stack.Screen name="cuponera" />
        <Stack.Screen name="cupones" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="auth/registro" />
        <Stack.Screen name="auth/activar" />
        <Stack.Screen name="auth/comercios/login" />
        <Stack.Screen name="comercio/perfil" />
        <Stack.Screen name="comercio/negocio" />
        <Stack.Screen name="comercio/escanear-cupon" />
        <Stack.Screen name="historia" />
        <Stack.Screen name="datos-historicos/index" />
        <Stack.Screen name="datos-historicos/[id]" />
        <Stack.Screen name="timeline-historico/[id]" />
        <Stack.Screen name="eventos/[id]" />
        <Stack.Screen name="mapa-detalle" />
        <Stack.Screen name="ruta-gastronomica/mapa" />
        <Stack.Screen name="ruta-gastronomica/lugar" />
        <Stack.Screen name="noticias/index" />
        <Stack.Screen name="noticias/[slug]" />
        <Stack.Screen name="rutas-transporte" />
        <Stack.Screen name="chat" />
      </Stack>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}
