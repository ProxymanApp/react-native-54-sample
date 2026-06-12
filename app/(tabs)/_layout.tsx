import { Stack } from 'expo-router/stack';

export default function MainLayout() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitle: true,
        headerShadowVisible: false,
      }}>
      <Stack.Screen
        name="index"
        options={{
          title: 'HTTP Console',
        }}
      />
    </Stack>
  );
}
