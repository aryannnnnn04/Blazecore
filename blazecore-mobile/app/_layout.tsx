import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { Colors } from '../constants/theme';

export default function RootLayout() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    setIsLoggedIn(false);
  }, []);

  if (isLoggedIn === null) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.bg }}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.bg },
      }}
      initialRouteName={isLoggedIn ? '(tabs)' : 'auth'}
    >
      <Stack.Screen
        name="auth"
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="profile"
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="project-details"
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="pdf-export"
        options={{ presentation: 'modal' }}
      />
    </Stack>
  );
}
