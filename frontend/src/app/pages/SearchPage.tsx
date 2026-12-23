import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import * as Location from "expo-location";
import type { Place, RootStackParamList } from "..";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import { Row, Section } from "@/components/ui/List";
import { TagRow } from "@/components/ui/PreferenceChips";
import { DEFAULT_CENTER, type, useTheme } from "@/constants/theme";
import { RouteItem, toCoordinates } from "@/types/routes";
import { API_URL, fetchData, mapboxToken } from "@/utils/apiHelper";
import { COVERED_BBOX } from "@/utils/coverage";
import { formatDistance, formatKm } from "@/utils/format";

const SEARCH_API = "https://api.mapbox.com/search/searchbox/v1";
const newSession = () => `${Math.random().toString(36).slice(2, 11)}${Date.now().toString(36)}`;

type Suggestion = {
  mapbox_id: string;
  name: string;
  full_address?: string;
  place_formatted?: string;
  distance?: number;
  feature_type?: string;
};

const SearchPage: React.FC<StackScreenProps<RootStackParamList, "Search">> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const session = useRef(newSession());
  const latest = useRef(0);
  const near = useRef<[number, number] | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recent, setRecent] = useState<RouteItem[]>([]);

  useEffect(() => {
    Location.getLastKnownPositionAsync()
      .then((position) => position ?? Location.getCurrentPositionAsync())
      .then((position) => {
        near.current = [position.coords.longitude, position.coords.latitude];
      })
      .catch(() => {});
    fetchData(`${API_URL}api/auth/routes/`)
      .then((routes: RouteItem[]) => setRecent(routes.slice(0, 5)))
      .catch(() => {});
  }, []);

  const search = useCallback(async (text: string) => {
    const id = ++latest.current;
    setSearching(true);
    setError(null);
    try {
      const response = await fetch(
        `${SEARCH_API}/suggest?q=${encodeURIComponent(text)}&language=ro&bbox=${COVERED_BBOX}&proximity=${(near.current ?? DEFAULT_CENTER).join(",")}` +
          `&session_token=${session.current}&access_token=${mapboxToken}`
      );
      if (!response.ok) throw new Error(`Search failed (${response.status})`);
      const data = await response.json();
      // Ignore answers to older keystrokes that arrive late.
      if (id === latest.current) {
        const places: Suggestion[] = (data.suggestions ?? []).filter(
          (s: Suggestion) => s.mapbox_id && s.feature_type !== "category"
        );
        // Without a position the distances are measured from the city center, so leave them out.
        setResults(near.current ? places : places.map((s) => ({ ...s, distance: undefined })));
      }
    } catch {
      if (id === latest.current) setError("Search isn't working right now. Check your connection.");
    } finally {
      if (id === latest.current) setSearching(false);
    }
  }, []);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      latest.current++;
      setResults(null);
      setSearching(false);
      setError(null);
      return;
    }
    const timer = setTimeout(() => search(text), 350);
    return () => clearTimeout(timer);
  }, [query, search]);

  const retrieve = async (suggestion: Suggestion): Promise<Place> => {
    const response = await fetch(
      `${SEARCH_API}/retrieve/${suggestion.mapbox_id}?language=ro&session_token=${session.current}&access_token=${mapboxToken}`
    );
    if (!response.ok) throw new Error(`Place lookup failed (${response.status})`);
    const feature = (await response.json()).features?.[0];
    if (!feature) throw new Error("Place not found");
    const [longitude, latitude] = feature.geometry.coordinates;
    return {
      latitude,
      longitude,
      name: feature.properties.name || suggestion.name,
      address: feature.properties.full_address || feature.properties.place_formatted,
    };
  };

  const openSuggestion = async (suggestion: Suggestion) => {
    setOpening(suggestion.mapbox_id);
    setError(null);
    try {
      // For a chain, look up every branch in the results and let the map choose.
      const branches =
        suggestion.feature_type === "brand"
          ? (results ?? []).filter((r) => r.name.toLowerCase() === suggestion.name.toLowerCase())
          : [suggestion];
      const found = (await Promise.allSettled(branches.map(retrieve))).flatMap((r) =>
        r.status === "fulfilled" ? [r.value] : []
      );
      if (!found.length) throw new Error("No places found");
      session.current = newSession();
      navigation.navigate("Home", {
        destination: found[0],
        choices: found.length > 1 ? found : undefined,
        waypoints: undefined,
      });
    } catch {
      setError("That place didn't open. Try again.");
    } finally {
      setOpening(null);
    }
  };

  const openRoute = async (item: RouteItem) => {
    setOpening(`route-${item.id}`);
    setError(null);
    try {
      const data = await fetchData(`${API_URL}api/auth/route/${item.id}/`);
      const points = toCoordinates(data.route);
      const end = points[points.length - 1];
      navigation.navigate("Home", {
        destination: { ...end, name: data.title || "Saved route" },
        choices: undefined,
        waypoints: points,
      });
    } catch {
      setError("That route didn't open. Try again.");
    } finally {
      setOpening(null);
    }
  };

  return (
    <View style={[styles.fill, { backgroundColor: theme.ground, paddingTop: insets.top + 8 }]}>
      <View style={styles.bar}>
        <View style={[styles.field, { backgroundColor: theme.surface, borderColor: theme.tint }]}>
          <Icon name="search" size={18} color={theme.inkMuted} />
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            placeholder="Where are you walking?"
            placeholderTextColor={theme.inkMuted}
            selectionColor={theme.tint}
            returnKeyType="search"
            autoCorrect={false}
            clearButtonMode="while-editing"
            accessibilityLabel="Destination"
            style={[styles.input, { color: theme.ink }]}
          />
        </View>
        <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.cancel}>
          <Text style={[type.body, { color: theme.tint }]}>Cancel</Text>
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ padding: 16, paddingTop: 18, paddingBottom: insets.bottom + 24 }}
      >
        {error && (
          <Text accessibilityLiveRegion="polite" style={[type.subhead, styles.error, { color: theme.danger }]}>
            {error}
          </Text>
        )}
        {results === null ? (
          searching ? (
            <ActivityIndicator color={theme.tint} style={styles.loading} />
          ) : recent.length > 0 ? (
            <Section title="Your recent routes">
              {recent.map((item) => (
                <Row
                  key={item.id}
                  icon="recent"
                  title={item.title?.trim() || "Untitled route"}
                  subtitle={formatKm(item.distance)}
                  onPress={() => openRoute(item)}
                  accessory={opening === `route-${item.id}` ? <ActivityIndicator color={theme.tint} /> : undefined}
                >
                  <TagRow tags={item.tags} />
                </Row>
              ))}
            </Section>
          ) : !error ? (
            <EmptyState
              icon="search"
              title="Search Cluj-Napoca"
              message="Type a street, a park or the name of a place. Walks you plan will be listed here."
            />
          ) : null
        ) : results.length > 0 ? (
          <Section>
            {results.map((item) => (
              <Row
                key={item.mapbox_id}
                icon={item.feature_type === "brand" ? "store" : "pin"}
                title={item.name}
                subtitle={
                  item.feature_type === "brand" ? "Show places near you" : item.full_address || item.place_formatted
                }
                value={item.distance ? formatDistance(item.distance) : null}
                onPress={() => openSuggestion(item)}
                accessory={opening === item.mapbox_id ? <ActivityIndicator color={theme.tint} /> : undefined}
              />
            ))}
          </Section>
        ) : (
          <EmptyState icon="search" title={`Nothing found for "${query.trim()}"`} message="WalkSafe only covers Cluj-Napoca. Check the spelling, or try a nearby street." />
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 16 },
  field: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  input: { flex: 1, fontSize: 17, paddingVertical: 12 },
  cancel: { minHeight: 48, paddingHorizontal: 14, justifyContent: "center" },
  error: { marginBottom: 14 },
  loading: { marginTop: 32 },
});

export default SearchPage;
