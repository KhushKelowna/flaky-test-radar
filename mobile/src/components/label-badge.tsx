import { StyleSheet, Text } from "react-native";
import type { ScoreLabel } from "../lib/types";
import { colors, labelColors } from "./theme";

export function LabelBadge({ label }: { label: ScoreLabel | null }) {
  if (!label) return <Text style={styles.none}>Not enough data</Text>;
  const c = labelColors[label];
  return <Text style={[styles.badge, { backgroundColor: c.bg, color: c.fg }]}>{label}</Text>;
}

const styles = StyleSheet.create({
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, fontSize: 12, fontWeight: "600", overflow: "hidden" },
  none: { fontSize: 12, color: colors.muted },
});
