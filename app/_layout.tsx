// app/_layout.tsx
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { AuthProvider, useAuth } from '../contexts/AuthContext';

// Componente interno que maneja la navegación después de tener el estado de auth
function RootLayoutNav() {
  const { user, loading: authLoading, hogarId } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const hasRedirected = useRef(false);

  useEffect(() => {
    if (authLoading) return;      // esperar a que cargue el estado de auth
    if (hasRedirected.current) return;

    const inAuth = segments[0] === '(auth)';
    const inOnboarding = segments[0] === '(onboarding)';
    const inTabs = segments[0] === '(tabs)';

    if (!user && !inAuth && !inOnboarding) {
      hasRedirected.current = true;
      router.replace('/(auth)/login');
    } 
    else if (user) {
      // Verificar si tiene hogarId (ya viene del contexto, no necesitamos consultar de nuevo)
      const tieneHogar = !!hogarId;
      if (tieneHogar && !inTabs) {
        hasRedirected.current = true;
        router.replace('/(tabs)');
      } else if (!tieneHogar && !inOnboarding) {
        hasRedirected.current = true;
        router.replace('/(onboarding)/create-household');
      }
    }
  }, [user, authLoading, hogarId, segments]);

  if (authLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
        <Text>Cargando...</Text>
      </View>
    );
  }

  return (
    <Stack>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
    </Stack>
  );
}

// Componente principal que provee el contexto de autenticación
export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}