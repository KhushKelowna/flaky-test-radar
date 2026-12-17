import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { FlakyList } from "../components/flaky-list";
import { ProjectPicker } from "../components/project-picker";
import { ErrorState, Loading } from "../components/states";
import { colors } from "../components/theme";
import { UpdatedBanner } from "../components/updated-banner";
import { useCached } from "../hooks/use-cached";
import { api } from "../lib/config";

const PROJECT_KEY = "radar-selected-project";

/** Flakiest tests for a chosen project (REQ-MOB-001), with pull to refresh and offline data (REQ-MOB-003). */
export default function FlakyTestsScreen() {
  const projects = useCached("projects", api.projects);
  const [slug, setSlug] = useState<string | null>(null);

  // Restore the last chosen project, else the first one.
  useEffect(() => {
    const list = projects.loaded?.data.projects;
    if (!list?.length || slug) return;
    AsyncStorage.getItem(PROJECT_KEY).then((saved) => {
      setSlug(list.some((p) => p.slug === saved) ? saved : list[0].slug);
    });
  }, [projects.loaded, slug]);

  const tests = useCached(slug ? `tests:${slug}` : null, () => api.projectTests(slug!));

  const select = (next: string) => {
    setSlug(next);
    AsyncStorage.setItem(PROJECT_KEY, next).catch(() => undefined);
  };

  if (projects.loading) return <Loading testID="dashboard-loading" />;
  if (!projects.loaded) return <ErrorState message={projects.error ?? "Unknown error"} onRetry={projects.refresh} />;
  if (projects.loaded.data.projects.length === 0)
    return (
      <Text testID="empty-projects" style={styles.empty}>
        No projects yet.
      </Text>
    );

  const header = (
    <View>
      <ProjectPicker projects={projects.loaded.data.projects} selected={slug} onSelect={select} />
      {tests.loaded && <UpdatedBanner updatedAt={tests.loaded.updatedAt} offline={tests.loaded.offline} />}
      <Text style={styles.heading}>Flakiest tests, last 30 days</Text>
    </View>
  );

  if (tests.loading && !tests.loaded)
    return (
      <View style={styles.fill}>
        {header}
        <Loading testID="tests-loading" />
      </View>
    );
  if (!tests.loaded)
    return (
      <View style={styles.fill}>
        {header}
        <ErrorState message={tests.error ?? "Unknown error"} onRetry={tests.refresh} />
      </View>
    );

  return (
    <FlakyList
      header={header}
      tests={tests.loaded.data.tests}
      refreshing={tests.refreshing}
      onRefresh={() => {
        projects.refresh();
        tests.refresh();
      }}
      onOpen={(id) => router.push({ pathname: "/tests/[id]", params: { id } })}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  heading: { fontSize: 13, fontWeight: "600", color: colors.muted, paddingHorizontal: 16, paddingBottom: 8, textTransform: "uppercase" },
  empty: { padding: 24, textAlign: "center", color: colors.muted },
});
