import React, { useCallback, useEffect, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import type { StackScreenProps } from "@react-navigation/stack";
import { BlurView } from "expo-blur";
import MapboxGL from "@rnmapbox/maps";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import type { Place, RootStackParamList } from "..";
import HelpSheet from "@/components/HelpSheet";
import { RouteLine, TrailMark } from "@/components/MapPieces";
import OfflineBanner from "@/components/OfflineBanner";
import PlanSheet, { PlanState } from "@/components/PlanSheet";
import { TAB_BAR_HEIGHT } from "@/components/TabBar";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import IconButton from "@/components/ui/IconButton";
import type { Tag } from "@/components/ui/PreferenceChips";
import { DEFAULT_CENTER, mapStyle, type, useTheme } from "@/constants/theme";
import { useConnectivity } from "@/context/ConnectivityProvider";
import { useAutoSync } from "@/hooks/useAutoSync";
import { useLivePosition } from "@/hooks/useLivePosition";
import { toCoordinates } from "@/types/routes";
import { API_URL, fetchData } from "@/utils/apiHelper";
import { isCovered } from "@/utils/coverage";
import { boundsOf, type Position } from "@/utils/routeProgress";
import { Coordinates, fetchWalkingRoute } from "@/utils/walkingRoute";

const HOME_POSITION = { accuracy: Location.Accuracy.High, distanceInterval: 5, quietMs: 20000 };

const HomePage: React.FC<StackScreenProps<RootStackParamList, "Home">> = ({ navigation, route }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const largeText = useWindowDimensions().fontScale > 1.4;
  const { isConnected } = useConnectivity();
  useAutoSync();

  const { destination, choices, waypoints } = route.params ?? {};
  const camera = useRef<MapboxGL.Camera>(null);
  const request = useRef<AbortController | null>(null);

  const focused = useIsFocused();
  const { permission, coords: here } = useLivePosition(focused, HOME_POSITION);
  const [mapVisible, setMapVisible] = useState(true);

  const [following, setFollowing] = useState(true);
  const [tags, setTags] = useState<Tag[]>([]);
  const [preferences, setPreferences] = useState<number[]>([]);
  const [plan, setPlan] = useState<PlanState>({ status: "idle" });
  const [sheetHeight, setSheetHeight] = useState(280);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    fetchData(`${API_URL}api/tags/displayable/`)
      .then(setTags)
      .catch((error: unknown) => console.warn("Route preferences didn't load:", error));
  }, []);

  const showRoute = useCallback(async (points: Coordinates[]) => {
    const walk = await fetchWalkingRoute(points);
    setPlan({ status: "ready", walk, points });
  }, []);

  // A new destination, or a saved route opened from another screen.
  useEffect(() => {
    request.current?.abort();
    setPlan({ status: "idle" });
    if (!destination) return;
    setFollowing(false);
    if (waypoints && waypoints.length > 1) {
      setPlan({ status: "loading", saved: true });
      showRoute(waypoints).catch(() =>
        setPlan({ status: "error", message: "This route didn't load. Check your connection and try again." })
      );
    }
  }, [destination, waypoints, showRoute]);

  useEffect(() => () => request.current?.abort(), []);

  // The map drops camera moves while another screen still slides off it.
  useEffect(() => {
    if (!focused) return setMapVisible(false);
    const timer = setTimeout(() => setMapVisible(true), 500);
    return () => clearTimeout(timer);
  }, [focused]);

  // Keep what matters in the space between the search field and the sheet.
  useEffect(() => {
    if (!destination || !mapVisible) return;
    const points: Position[] =
      plan.status === "ready"
        ? plan.walk.line
        : choices?.length
          ? choices.map((c) => [c.longitude, c.latitude])
          : [[destination.longitude, destination.latitude]];
    const padding = [insets.top + 135, 60, sheetHeight + 40, 60];
    if (points.length > 1) {
      const { ne, sw } = boundsOf(points);
      camera.current?.fitBounds(ne, sw, padding, 700);
    } else {
      camera.current?.setCamera({
        centerCoordinate: points[0],
        zoomLevel: 15,
        animationMode: "easeTo",
        animationDuration: 700,
        padding: { paddingTop: padding[0], paddingRight: 0, paddingBottom: padding[2], paddingLeft: 0 },
      });
    }
  }, [destination, choices, plan, sheetHeight, insets.top, mapVisible]);

  // Follow the user from here instead of with the camera's `followUserLocation`:
  // on the new architecture @rnmapbox/maps 10.1 reads `false` as `true`, and the
  // camera could never leave the user again.
  useEffect(() => {
    if (!following || destination || !here || !mapVisible) return;
    camera.current?.setCamera({
      centerCoordinate: [here.longitude, here.latitude],
      zoomLevel: 15,
      heading: 0,
      pitch: 0,
      animationMode: "easeTo",
      animationDuration: 600,
    });
  }, [following, destination, here, mapVisible]);

  const findRoute = async () => {
    if (!destination) return;
    if (!here) {
      setPlan({ status: "error", message: "WalkSafe needs your location to plan from where you are." });
      return;
    }
    if (!isCovered(here) || !isCovered(destination)) {
      setPlan({ status: "error", message: "WalkSafe can only plan walks inside Cluj-Napoca for now." });
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPlan({ status: "loading" });
    try {
      const data = await fetchData(`${API_URL}api/auth/route/`, {
        method: "POST",
        signal: controller.signal,
        data: {
          start_latitude: here.latitude,
          start_longitude: here.longitude,
          end_latitude: destination.latitude,
          end_longitude: destination.longitude,
          tag_ids: preferences,
          title: destination.name.slice(0, 100),
        },
      });
      if (controller.signal.aborted) return;
      await showRoute(toCoordinates(data.route));
      if (controller.signal.aborted) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      if (!controller.signal.aborted) {
        setPlan({ status: "error", message: "The route couldn't be created. Try again in a moment." });
      }
    }
  };

  const cancelRequest = () => {
    request.current?.abort();
    setPlan({ status: "idle" });
  };

  const clearDestination = () => {
    request.current?.abort();
    navigation.setParams({ destination: undefined, choices: undefined, waypoints: undefined });
    setFollowing(true);
  };

  const bottomInset = destination ? sheetHeight + 14 : TAB_BAR_HEIGHT + insets.bottom + 16;
  const places: Place[] = choices?.length ? choices : destination ? [destination] : [];

  return (
    <View style={[styles.fill, { backgroundColor: theme.ground }]}>
      <MapboxGL.MapView
        style={styles.fill}
        styleURL={mapStyle[theme.scheme]}
        scaleBarEnabled={false}
        logoPosition={{ bottom: bottomInset - 8, left: 12 }}
        attributionPosition={{ bottom: bottomInset - 8, left: 100 }}
        compassPosition={{ top: insets.top + 76, right: 18 }}
        onCameraChanged={(state) => {
          if (state.gestures.isGestureActive) setFollowing(false);
        }}
      >
        <MapboxGL.Camera
          ref={camera}
          defaultSettings={{ centerCoordinate: DEFAULT_CENTER, zoomLevel: 13 }}
        />
        {plan.status === "ready" && <RouteLine line={plan.walk.line} />}
        {permission === "granted" && <MapboxGL.LocationPuck puckBearing="heading" puckBearingEnabled />}
        {places.map((place, i) => (
          <TrailMark
            key={`${place.latitude},${place.longitude},${i}`}
            id={`place-${i}`}
            coordinate={[place.longitude, place.latitude]}
            label={choices && choices.length > 1 ? place.address?.split(",")[0] || place.name : undefined}
            onPress={
              choices && choices.length > 1
                ? () => navigation.setParams({ destination: place, choices: undefined })
                : undefined
            }
          />
        ))}
      </MapboxGL.MapView>

      {/* Keeps the clock and battery readable over street names. */}
      <BlurView
        pointerEvents="none"
        intensity={30}
        tint={theme.scheme === "dark" ? "dark" : "light"}
        style={[styles.statusBar, { height: insets.top }]}
      />

      <View style={[styles.top, { top: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable
          onPress={() => navigation.navigate("Search")}
          accessibilityRole="search"
          accessibilityLabel="Search for a destination"
          style={({ pressed }) => [
            styles.search,
            { backgroundColor: theme.raised, shadowOpacity: theme.shadow, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Icon name="search" size={19} color={theme.inkMuted} />
          <Text maxFontSizeMultiplier={1.35} style={[type.body, styles.searchText, { color: theme.inkMuted }]} numberOfLines={1}>
            {largeText ? "Where to?" : "Where are you walking?"}
          </Text>
        </Pressable>
        <OfflineBanner message="You're offline. New routes need a connection." />
        {permission === "denied" && (
          <View style={[styles.notice, { backgroundColor: theme.raised, shadowOpacity: theme.shadow }]}>
            <Text style={[type.subhead, { color: theme.ink }]}>
              Turn on location so WalkSafe can plan from where you are.
            </Text>
            <Button kind="quiet" title="Open Settings" onPress={() => Linking.openSettings()} />
          </View>
        )}
      </View>

      <View style={[styles.side, { bottom: bottomInset }]}>
        <IconButton floating icon="help" label="Help: call 112 or share your location" onPress={() => setHelpOpen(true)} />
        {!destination && (
          <IconButton
            floating
            icon={following ? "locationActive" : "location"}
            label="Center on my location"
            onPress={() => setFollowing(true)}
          />
        )}
      </View>

      {destination && (
        <View style={styles.sheet} onLayout={(e) => setSheetHeight(Math.round(e.nativeEvent.layout.height))}>
          <PlanSheet
            destination={destination}
            choosing={!!choices && choices.length > 1 ? choices.length : 0}
            plan={plan}
            tags={tags}
            preferences={preferences}
            online={isConnected}
            onTogglePreference={(id) =>
              setPreferences((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))
            }
            onFind={findRoute}
            onCancel={cancelRequest}
            onChange={() => setPlan({ status: "idle" })}
            onClose={clearDestination}
            onStart={(points) =>
              navigation.navigate("NavigationView", { waypoints: points, destinationName: destination.name })
            }
          />
        </View>
      )}

      <HelpSheet visible={helpOpen} onClose={() => setHelpOpen(false)} destinationName={destination?.name} />
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  statusBar: { position: "absolute", top: 0, left: 0, right: 0 },
  top: { position: "absolute", left: 16, right: 16, gap: 10 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 16,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 10,
    elevation: 5,
  },
  searchText: { flex: 1 },
  notice: {
    padding: 14,
    gap: 12,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 10,
  },
  side: { position: "absolute", right: 16, gap: 12 },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0 },
});

export default HomePage;
