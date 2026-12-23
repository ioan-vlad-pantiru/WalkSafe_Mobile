import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import type { RootStackParamList } from "..";
import OfflineBanner from "@/components/OfflineBanner";
import { TAB_BAR_HEIGHT } from "@/components/TabBar";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import { PreferenceChips, TagRow } from "@/components/ui/PreferenceChips";
import { radius, type, useTheme } from "@/constants/theme";
import { useConnectivity } from "@/context/ConnectivityProvider";
import { useAutoSync } from "@/hooks/useAutoSync";
import type { RouteItem } from "@/types/routes";
import { formatBackendDuration, formatKm } from "@/utils/format";
import { fetchRoutesOfflineCapable } from "@/utils/offlineApi";

const ExplorePage: React.FC<StackScreenProps<RootStackParamList, "Explore">> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isConnected, isInternetReachable } = useConnectivity();
  useAutoSync();

  const [routes, setRoutes] = useState<RouteItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState<number[]>([]);

  const load = useCallback(async () => {
    try {
      const result: any = await fetchRoutesOfflineCapable(isConnected && isInternetReachable);
      setRoutes(result.data);
      setFailed(!!result.error && result.data.length === 0);
    } catch {
      setFailed(true);
      setRoutes([]);
    }
  }, [isConnected, isInternetReachable]);

  useEffect(() => {
    load();
  }, [load]);

  const tags = useMemo(
    () => [...new Set((routes ?? []).flatMap((r) => r.tags ?? []))].sort().map((name, id) => ({ id, name })),
    [routes]
  );
  const shown = useMemo(() => {
    const wanted = tags.filter((t) => filters.includes(t.id)).map((t) => t.name);
    return (routes ?? []).filter((r) => wanted.every((name) => r.tags?.includes(name)));
  }, [routes, tags, filters]);

  const renderRoute = ({ item }: { item: RouteItem }) => {
    const facts = [formatKm(item.distance), formatBackendDuration(item.estimated_time)].filter(Boolean).join(", ");
    return (
      <Pressable
        onPress={() => navigation.navigate("RouteView", { routeData: item })}
        accessibilityRole="button"
        style={({ pressed }) => [styles.card, { backgroundColor: pressed ? theme.fill : theme.surface }]}
      >
        <View style={styles.cardTop}>
          <Text numberOfLines={2} style={[type.headline, styles.grow, { color: theme.ink }]}>
            {item.title?.trim() || "Untitled route"}
          </Text>
          {item.average_rating && (
            <View style={styles.rating} accessible accessibilityLabel={`Rated ${item.average_rating} out of 5`}>
              <Icon name="star" size={14} color={theme.tint} />
              <Text style={[type.subhead, styles.numbers, { color: theme.ink }]}>
                {Number(item.average_rating).toFixed(1)}
              </Text>
            </View>
          )}
        </View>
        <Text style={[type.subhead, { color: theme.inkMuted }]}>
          {[facts, item.user?.username && `by ${item.user.username}`].filter(Boolean).join(", ")}
        </Text>
        <TagRow tags={item.tags} />
      </Pressable>
    );
  };

  return (
    <FlatList
      style={{ backgroundColor: theme.ground }}
      data={shown}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderRoute}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingHorizontal: 16,
        paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24,
        gap: 10,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing || routes === null}
          tintColor={theme.tint}
          progressViewOffset={insets.top}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[type.largeTitle, { color: theme.ink }]}>
            Explore
          </Text>
          <OfflineBanner />
          {tags.length > 0 && (
            <PreferenceChips
              tags={tags}
              selected={filters}
              onToggle={(id) => setFilters((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))}
            />
          )}
        </View>
      }
      ListEmptyComponent={
        routes === null ? null : failed ? (
          <EmptyState
            icon="warning"
            title="Routes didn't load"
            message="Check your connection and try again."
            action={{ title: "Try again", onPress: load }}
          />
        ) : filters.length > 0 ? (
          <EmptyState
            icon="explore"
            title="No matching routes"
            message="No public route has everything you picked."
            action={{ title: "Clear filters", onPress: () => setFilters([]) }}
          />
        ) : (
          <EmptyState
            icon="explore"
            title="No public routes yet"
            message="Plan a walk, open it from your profile, and make it public to share it here."
            action={{ title: "Plan a walk", onPress: () => navigation.navigate("Search") }}
          />
        )
      }
    />
  );
};

const styles = StyleSheet.create({
  header: { gap: 14, marginBottom: 8 },
  card: { borderRadius: radius.m, padding: 16, gap: 6 },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  grow: { flex: 1 },
  rating: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 22 },
  numbers: { fontWeight: "600", fontVariant: ["tabular-nums"] },
});

export default ExplorePage;
