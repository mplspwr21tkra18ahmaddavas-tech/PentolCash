import { Stack } from 'expo-router';
import { KeyboardAvoidingView } from 'react-native';
import { AlertHost } from '../components/besar';

export default function RootLayout() {
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#FFFFFF' }} behavior="padding">
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="ai" />
      </Stack>
      <AlertHost />
    </KeyboardAvoidingView>
  );
}
