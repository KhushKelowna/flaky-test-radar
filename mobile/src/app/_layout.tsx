import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: "#fafafa" } }}>
        <Stack.Screen name="index" options={{ title: "Flaky Test Radar" }} />
        <Stack.Screen name="tests/[id]" options={{ title: "Test" }} />
      </Stack>
    </>
  );
}
