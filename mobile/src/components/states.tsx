import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "./theme";

export function Loading({ testID }: { testID: string }) {
  return (
    <View testID={testID} style={styles.center}>
      <ActivityIndicator />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View testID="load-error" style={styles.center}>
      <Text style={styles.title}>Couldn&apos;t load data</Text>
      <Text style={styles.text}>{message}</Text>
      <Pressable testID="retry" accessibilityRole="button" onPress={onRetry} style={styles.button}>
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 8 },
  title: { fontSize: 16, fontWeight: "600", color: colors.text },
  text: { color: colors.muted, textAlign: "center" },
  button: { marginTop: 8, backgroundColor: colors.text, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  buttonText: { color: "#fff", fontWeight: "600" },
});
