import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { formatScore } from "../lib/format";
import type { TestDetail } from "../lib/types";
import { LabelBadge } from "./label-badge";
import { colors, statusStyle } from "./theme";

type Props = { test: TestDetail; onOpenRun: (url: string) => void; header?: React.ReactElement };

const when = (iso: string) => iso.slice(0, 16).replace("T", " ") + " UTC";

/** Score, label, result strip and latest failure (REQ-MOB-002), with web-matching test IDs (REQ-MOB-004). */
export function TestDetailView({ test, onOpenRun, header }: Props) {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      {header}
      <Text style={styles.suite}>{test.suite}</Text>
      <Text testID="test-name" style={styles.title}>
        {test.name}
      </Text>

      <View style={styles.card}>
        <Text style={styles.caption}>Flaky score, last 30 days</Text>
        <View style={styles.scoreRow}>
          <Text testID="test-score" style={styles.score}>
            {formatScore(test.score.score)}
          </Text>
          {test.score.score !== null && <LabelBadge label={test.score.label} />}
        </View>
        <Text style={styles.caption}>{`${test.score.countedResults} counted results`}</Text>
      </View>

      <Text style={styles.heading}>{`Last ${test.history.length} results`}</Text>
      <Text style={styles.caption}>Oldest left, newest right. Tap a result to open its CI run.</Text>
      <View testID="result-strip" style={styles.strip} accessibilityLabel="Results, oldest first">
        {test.history.map((entry) => {
          const s = statusStyle[entry.status];
          return (
            <Pressable
              key={entry.resultId}
              testID={`result-${entry.status}`}
              accessibilityRole="link"
              accessibilityLabel={`${s.label}, ${when(entry.startedAt)}, commit ${entry.commitSha.slice(0, 7)}`}
              onPress={() => onOpenRun(entry.runUrl)}
              style={[styles.cell, { backgroundColor: s.bg }]}
            >
              <Text style={styles.symbol}>{s.symbol}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.heading}>Latest failure</Text>
      <View testID="latest-failure" style={styles.card}>
        {test.latestFailure ? (
          <>
            <Text style={styles.caption}>{`${when(test.latestFailure.startedAt)} · ${test.latestFailure.commitSha.slice(0, 7)}`}</Text>
            <Text style={styles.message}>{test.latestFailure.message ?? "No failure message."}</Text>
            <Pressable
              testID="latest-failure-run"
              accessibilityRole="link"
              onPress={() => onOpenRun(test.latestFailure!.runUrl)}
            >
              <Text style={styles.link}>Open CI run</Text>
            </Pressable>
          </>
        ) : (
          <Text style={styles.caption}>No failures recorded.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 8 },
  suite: { fontSize: 12, color: colors.muted, fontFamily: "monospace" },
  title: { fontSize: 22, fontWeight: "700", color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 6, marginTop: 8 },
  caption: { fontSize: 12, color: colors.muted },
  scoreRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  score: { fontSize: 32, fontWeight: "800", color: colors.text },
  heading: { fontSize: 16, fontWeight: "600", color: colors.text, marginTop: 16 },
  strip: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 },
  cell: { width: 22, height: 30, borderRadius: 3, alignItems: "center", justifyContent: "center" },
  symbol: { color: "#fff", fontWeight: "700", fontSize: 12 },
  message: { fontFamily: "monospace", fontSize: 13, color: colors.text },
  link: { color: colors.accent, fontWeight: "600", marginTop: 4 },
});
