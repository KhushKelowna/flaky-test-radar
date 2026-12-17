import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { formatScore } from "../lib/format";
import type { TestScore } from "../lib/types";
import { LabelBadge } from "./label-badge";
import { colors } from "./theme";

type Props = {
  tests: TestScore[];
  onOpen: (testId: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
  header?: React.ReactElement;
};

/** Flakiest tests first (REQ-MOB-001). Pull to refresh (REQ-MOB-003). Test IDs match the web (REQ-MOB-004). */
export function FlakyList({ tests, onOpen, refreshing, onRefresh, header }: Props) {
  return (
    <FlatList
      testID="flaky-table"
      data={tests}
      keyExtractor={(t) => t.testId}
      ListHeaderComponent={header}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListEmptyComponent={
        <Text testID="empty-flaky" style={styles.empty}>
          No tests ran in the last 30 days.
        </Text>
      }
      renderItem={({ item }) => (
        <Pressable
          testID={`flaky-row-${item.testId}`}
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, ${formatScore(item.score)}, ${item.label ?? "not enough data"}`}
          onPress={() => onOpen(item.testId)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <View style={styles.names}>
            <Text style={styles.name} numberOfLines={2}>
              {item.name}
            </Text>
            <Text style={styles.suite} numberOfLines={1}>
              {item.suite}
            </Text>
          </View>
          <View style={styles.score}>
            {item.score !== null && <Text style={styles.percent}>{formatScore(item.score)}</Text>}
            <LabelBadge label={item.label} />
          </View>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.background },
  names: { flex: 1, gap: 2 },
  name: { fontSize: 15, color: colors.text, fontWeight: "500" },
  suite: { fontSize: 12, color: colors.muted, fontFamily: "monospace" },
  score: { alignItems: "flex-end", gap: 4 },
  percent: { fontSize: 15, fontWeight: "700", color: colors.text },
  empty: { padding: 24, textAlign: "center", color: colors.muted },
});
