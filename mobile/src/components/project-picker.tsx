import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import type { Project } from "../lib/types";
import { colors } from "./theme";

type Props = { projects: Project[]; selected: string | null; onSelect: (slug: string) => void };

/** Project chips (REQ-MOB-001). `filter-project` matches the web's project filter (REQ-MOB-004). */
export function ProjectPicker({ projects, selected, onSelect }: Props) {
  return (
    <ScrollView testID="filter-project" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {projects.map((p) => {
        const active = p.slug === selected;
        return (
          <Pressable
            key={p.slug}
            testID={`filter-project-${p.slug}`}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(p.slug)}
            style={[styles.chip, active && styles.active]}
          >
            <Text style={[styles.text, active && styles.activeText]}>{p.name}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.surface },
  active: { backgroundColor: colors.text, borderColor: colors.text },
  text: { color: colors.text, fontSize: 14 },
  activeText: { color: "#fff", fontWeight: "600" },
});
