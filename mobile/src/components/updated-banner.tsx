import { StyleSheet, Text, type TextStyle } from "react-native";
import { formatUpdated } from "../lib/format";
import { colors } from "./theme";

/** "Last updated" time, with an offline notice when showing cached data (REQ-MOB-003). */
type Props = { updatedAt: string; offline: boolean; now?: Date; style?: TextStyle };

export function UpdatedBanner({ updatedAt, offline, now, style }: Props) {
  const text = `${offline ? "Offline. " : ""}${formatUpdated(updatedAt, now)}`;
  return (
    <Text testID="last-updated" style={[styles.text, offline && styles.offline, style]}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 12, color: colors.muted, paddingHorizontal: 16, paddingBottom: 8 },
  offline: { color: "#92400e", fontWeight: "600" },
});
