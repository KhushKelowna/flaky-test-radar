import { Stack, useLocalSearchParams } from "expo-router";
import { Linking, RefreshControl, ScrollView } from "react-native";
import { ErrorState, Loading } from "../../components/states";
import { TestDetailView } from "../../components/test-detail-view";
import { UpdatedBanner } from "../../components/updated-banner";
import { useCached } from "../../hooks/use-cached";
import { api } from "../../lib/config";

/** One test: score, label, result strip and latest failure (REQ-MOB-002). */
export default function TestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const test = useCached(`test:${id}`, () => api.test(id));

  if (test.loading) return <Loading testID="test-loading" />;
  if (!test.loaded) return <ErrorState message={test.error ?? "Unknown error"} onRetry={test.refresh} />;

  return (
    <ScrollView refreshControl={<RefreshControl refreshing={test.refreshing} onRefresh={test.refresh} />}>
      <Stack.Screen options={{ title: test.loaded.data.test.project.name }} />
      <TestDetailView
        test={test.loaded.data.test}
        onOpenRun={(url) => Linking.openURL(url)}
        header={<UpdatedBanner updatedAt={test.loaded.updatedAt} offline={test.loaded.offline} style={{ paddingHorizontal: 0 }} />}
      />
    </ScrollView>
  );
}
