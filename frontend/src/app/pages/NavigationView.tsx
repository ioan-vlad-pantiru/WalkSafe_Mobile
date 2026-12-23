import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Alert, Linking, StatusBar, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import { BlurView } from "expo-blur";
import MapboxGL from "@rnmapbox/maps";
import * as Haptics from "expo-haptics";
import { useKeepAwake } from "expo-keep-awake";
import * as Location from "expo-location";
import type { RootStackParamList } from "..";
import HelpSheet from "@/components/HelpSheet";
import { RouteLine, TrailMark } from "@/components/MapPieces";
import Button from "@/components/ui/Button";
import Icon, { IconName } from "@/components/ui/Icon";
import IconButton from "@/components/ui/IconButton";
import Sign from "@/components/ui/Sign";
import { mapStyle, radius, signFont, type, useTheme } from "@/constants/theme";
import { useLivePosition } from "@/hooks/useLivePosition";
import { formatClock, formatDistance, formatDuration } from "@/utils/format";
import { boundsOf, distanceBetween, matchToRoute, nextStepIndex, routeBearing, type Position, type RouteMatch } from "@/utils/routeProgress";
import { Coordinates, fetchWalkingRoute, RouteStep, WalkingRoute } from "@/utils/walkingRoute";

const OFF_ROUTE_METERS = 40;
const OFF_ROUTE_FIXES = 3;
const ARRIVAL_METERS = 20;
const WALK_POSITION = { accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 3, quietMs: 6000 };

const maneuverIcon = ({ type: kind, modifier }: RouteStep): IconName => {
  if (kind === "arrive") return "flag";
  if (modifier === "uturn") return "uturn";
  if (/roundabout|rotary/.test(kind)) return "roundabout";
  if (modifier === "slight left") return "slightLeft";
  if (modifier === "slight right") return "slightRight";
  if (modifier.includes("left")) return "left";
  if (modifier.includes("right")) return "right";
  return "straight";
};

const toPosition = (c: Coordinates): Position => [c.longitude, c.latitude];

const NavigationView: React.FC<StackScreenProps<RootStackParamList, "NavigationView">> = ({ route, navigation }) => {
  const { waypoints, destinationName } = route.params;
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const largeText = useWindowDimensions().fontScale > 1.4;
  useKeepAwake();

  const camera = useRef<MapboxGL.Camera>(null);
  const startedAt = useRef(Date.now());
  const along = useRef(0);
  const strayFixes = useRef(0);
  const joined = useRef(false);
  const announced = useRef(-1);

  const [walk, setWalk] = useState<WalkingRoute | null>(null);
  const [loadError, setLoadError] = useState(false);
  const { permission, coords } = useLivePosition(true, WALK_POSITION);
  const denied = permission === "denied";
  const here = useMemo<Position | null>(() => coords && [coords.longitude, coords.latitude], [coords]);
  const [match, setMatch] = useState<RouteMatch | null>(null);
  const [offRoute, setOffRoute] = useState(false);
  const [rerouting, setRerouting] = useState(false);
  const [arrivedAfter, setArrivedAfter] = useState<number | null>(null);
  const [following, setFollowing] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [topHeight, setTopHeight] = useState(150);
  const [bottomHeight, setBottomHeight] = useState(150);

  const load = useCallback(async (points: Coordinates[]) => {
    const next = await fetchWalkingRoute(points);
    along.current = 0;
    strayFixes.current = 0;
    announced.current = -1;
    setMatch(null);
    setOffRoute(false);
    setWalk(next);
  }, []);

  const loadInitial = useCallback(() => {
    setLoadError(false);
    load(waypoints).catch(() => setLoadError(true));
  }, [load, waypoints]);

  useEffect(loadInitial, [loadInitial]);

  // Follow the walker along the route.
  useEffect(() => {
    if (!walk || !here || arrivedAfter !== null) return;
    const next = matchToRoute(walk.line, here, along.current);

    if (next.offset > OFF_ROUTE_METERS) {
      strayFixes.current += 1;
      if (strayFixes.current >= OFF_ROUTE_FIXES || !joined.current) setOffRoute(true);
      return;
    }
    strayFixes.current = 0;
    joined.current = true;
    along.current = next.along;
    setOffRoute(false);
    setMatch(next);

    const left = walk.distance - next.along;
    const toEnd = distanceBetween(here, walk.line[walk.line.length - 1]);
    // Some routes finish with a small loop. Standing at the destination counts.
    if (left < ARRIVAL_METERS || (toEnd < ARRIVAL_METERS && left < 300)) {
      setArrivedAfter((Date.now() - startedAt.current) / 1000);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }, [here, walk, arrivedAfter]);

  const progress = match?.along ?? 0;
  const stepIndex = walk ? nextStepIndex(walk.steps, progress) : 0;
  const step = walk?.steps[stepIndex];
  const afterNext = walk?.steps[stepIndex + 1];
  const remaining = walk ? Math.max(0, walk.distance - progress) : 0;
  const secondsLeft = walk && walk.distance > 0 ? walk.duration * (remaining / walk.distance) : 0;
  const arrived = arrivedAfter !== null;

  useEffect(() => {
    if (!step || offRoute || arrived || announced.current === stepIndex) return;
    if (announced.current !== -1) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    announced.current = stepIndex;
    AccessibilityInfo.announceForAccessibility(step.instruction);
  }, [step, stepIndex, offRoute, arrived]);

  const [ahead, walked] = useMemo<[Position[], Position[] | undefined]>(() => {
    if (!walk) return [[], undefined];
    if (!match || offRoute) return [walk.line, undefined];
    return [
      [match.point, ...walk.line.slice(match.segment + 1)],
      [...walk.line.slice(0, match.segment + 1), match.point],
    ];
  }, [walk, match, offRoute]);

  const reroute = async () => {
    if (!here || !walk) return;
    setRerouting(true);
    const current: Coordinates = { longitude: here[0], latitude: here[1] };
    // Before joining, walk to the start. After that, rejoin at the next point ahead.
    const rest = joined.current
      ? waypoints.filter((p, i) => i === waypoints.length - 1 || matchToRoute(walk.line, toPosition(p), along.current).along > along.current + 20)
      : waypoints;
    try {
      await load([current, ...rest]);
      setFollowing(true);
    } catch {
      Alert.alert("No new directions", "Check your connection and try again. The original route is still on the map.");
    } finally {
      setRerouting(false);
    }
  };

  // Turn the map along the route. Not done with the camera's `followUserLocation`,
  // see HomePage.
  useEffect(() => {
    if (!following || !here || arrived) return;
    const onRoute = walk && match && !offRoute;
    camera.current?.setCamera({
      centerCoordinate: onRoute ? match.point : here,
      heading: onRoute ? routeBearing(walk.line, match) : undefined,
      zoomLevel: 17.3,
      pitch: 50,
      padding: {
        paddingTop: topHeight + insets.top + 160,
        paddingBottom: bottomHeight + 20,
        paddingLeft: 0,
        paddingRight: 0,
      },
      animationMode: "linearTo",
      animationDuration: 900,
    });
  }, [following, here, match, offRoute, walk, arrived, topHeight, bottomHeight, insets.top]);

  const showOverview = () => {
    if (!walk) return;
    setFollowing(false);
    camera.current?.setCamera({
      bounds: boundsOf(walk.line),
      heading: 0,
      pitch: 0,
      padding: {
        paddingTop: topHeight + insets.top + 70,
        paddingBottom: bottomHeight + 30,
        paddingLeft: 50,
        paddingRight: 70,
      },
      animationMode: "easeTo",
      animationDuration: 600,
    });
  };

  const confirmEnd = () =>
    Alert.alert("End this walk?", "Directions will stop.", [
      { text: "Keep walking", style: "cancel" },
      { text: "End walk", style: "destructive", onPress: () => navigation.goBack() },
    ]);

  const finish = () => navigation.reset({ index: 0, routes: [{ name: "Home" }] });

  const renderSign = () => {
    if (loadError) {
      return (
        <View style={styles.signBlock}>
          <Text style={[styles.message, { color: theme.signText }]}>Directions didn't load</Text>
          <Button title="Try again" kind="quiet" icon="reroute" onPress={loadInitial} />
        </View>
      );
    }
    if (denied) {
      return (
        <View style={styles.signBlock}>
          <Text style={[styles.message, { color: theme.signText }]}>Turn on location to get directions</Text>
          <Button title="Open Settings" kind="quiet" onPress={() => Linking.openSettings()} />
        </View>
      );
    }
    if (!walk || !step || !here) {
      return (
        <Text style={[styles.message, { color: theme.signText }]}>
          {walk ? "Finding where you are…" : "Loading directions…"}
        </Text>
      );
    }
    if (offRoute) {
      const offset = matchToRoute(walk.line, here, along.current).offset;
      return (
        <View style={styles.signBlock}>
          <Text accessibilityLiveRegion="assertive" style={[styles.message, { color: theme.signText }]}>
            You're {formatDistance(offset)} from the route
          </Text>
          <Button
            title={joined.current ? "Guide me back" : "Guide me to the start"}
            kind="trail"
            icon="reroute"
            loading={rerouting}
            onPress={reroute}
          />
        </View>
      );
    }
    return (
      <>
        <View style={styles.turn} accessible accessibilityLabel={`In ${formatDistance(step.at - progress)}, ${step.instruction}`}>
          <Icon name={maneuverIcon(step)} size={50} color={theme.signText} weight="bold" />
          <View style={styles.grow}>
            <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.distance, { color: theme.signText }]}>
              {formatDistance(step.at - progress)}
            </Text>
            <Text maxFontSizeMultiplier={1.5} numberOfLines={3} style={[styles.instruction, { color: theme.signText }]}>
              {step.instruction}
            </Text>
          </View>
        </View>
        {afterNext && (
          <View style={[styles.then, { borderTopColor: theme.signLine }]}>
            <Text style={[type.subhead, { color: theme.signTextMuted }]}>Then</Text>
            <Icon name={maneuverIcon(afterNext)} size={17} color={theme.signTextMuted} />
            <Text numberOfLines={1} style={[type.subhead, styles.grow, { color: theme.signTextMuted }]}>
              {afterNext.instruction}
            </Text>
          </View>
        )}
      </>
    );
  };

  return (
    <View style={[styles.fill, { backgroundColor: theme.ground }]}>
      <StatusBar barStyle={theme.scheme === "dark" ? "light-content" : "dark-content"} />
      <MapboxGL.MapView
        style={styles.fill}
        styleURL={mapStyle[theme.scheme]}
        scaleBarEnabled={false}
        logoPosition={{ bottom: bottomHeight + 6, left: 12 }}
        attributionPosition={{ bottom: bottomHeight + 6, left: 100 }}
        onCameraChanged={(state) => {
          if (state.gestures.isGestureActive) setFollowing(false);
        }}
      >
        <MapboxGL.Camera
          ref={camera}
          defaultSettings={{ centerCoordinate: toPosition(waypoints[0]), zoomLevel: 16 }}
        />
        {walk && <RouteLine line={ahead} walked={walked} />}
        {/* Far ahead it would only stick to the horizon, behind the sign. */}
        {(!following || remaining < 500) && (
          <TrailMark id="destination" coordinate={toPosition(waypoints[waypoints.length - 1])} />
        )}
        {!denied && <MapboxGL.LocationPuck puckBearing="course" puckBearingEnabled />}
      </MapboxGL.MapView>

      <BlurView
        pointerEvents="none"
        intensity={30}
        tint={theme.scheme === "dark" ? "dark" : "light"}
        style={[styles.statusBar, { height: insets.top }]}
      />

      {!arrived && (
        <View
          style={[styles.top, { top: insets.top + 4 }]}
          onLayout={(e) => setTopHeight(Math.round(e.nativeEvent.layout.height))}
        >
          <Sign style={[styles.lifted, { shadowOpacity: theme.shadow + 0.1 }]}>{renderSign()}</Sign>
        </View>
      )}

      {!arrived && (
        <View style={[styles.side, { bottom: bottomHeight + 14 }]}>
          {walk && <IconButton floating icon="overview" label="Show the whole route" onPress={showOverview} />}
          {!following && (
            <IconButton floating icon="locationActive" label="Follow my position" onPress={() => setFollowing(true)} />
          )}
        </View>
      )}

      <View
        style={[
          styles.bottom,
          { backgroundColor: theme.ground, paddingBottom: insets.bottom + 8, shadowOpacity: theme.shadow },
        ]}
        onLayout={(e) => setBottomHeight(Math.round(e.nativeEvent.layout.height))}
      >
        {arrived ? (
          <View style={styles.arrived}>
            <Sign>
              <Text accessibilityLiveRegion="assertive" style={[type.subhead, { color: theme.signTextMuted }]}>
                You've arrived
              </Text>
              <Text numberOfLines={2} style={[styles.message, { color: theme.signText }]}>
                {destinationName}
              </Text>
            </Sign>
            <Text style={[type.body, styles.summary, { color: theme.ink }]}>
              You walked for {formatDuration(arrivedAfter)}.
            </Text>
            <Button title="Done" onPress={finish} />
          </View>
        ) : (
          <>
            <View style={largeText ? styles.etaStacked : styles.eta}>
              <View style={!largeText && styles.grow}>
                <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.minutes, { color: theme.ink }]}>
                  {walk ? formatDuration(secondsLeft) : "–"}
                </Text>
                <Text maxFontSizeMultiplier={1.5} numberOfLines={2} style={[type.subhead, { color: theme.inkMuted }]}>
                  {walk
                    ? `${formatDistance(remaining)}, arriving ${formatClock(new Date(Date.now() + secondsLeft * 1000))}`
                    : destinationName}
                </Text>
              </View>
              <View style={styles.etaActions}>
                <Button title="Help" icon="help" kind="quiet" onPress={() => setHelpOpen(true)} style={largeText && styles.grow} />
                <Button title="End" kind="danger" onPress={confirmEnd} style={largeText && styles.grow} />
              </View>
            </View>
          </>
        )}
      </View>

      <HelpSheet visible={helpOpen} onClose={() => setHelpOpen(false)} destinationName={destinationName} />
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flex: 1 },
  statusBar: { position: "absolute", top: 0, left: 0, right: 0 },
  top: { position: "absolute", left: 10, right: 10 },
  lifted: { shadowColor: "#000", shadowOffset: { width: 0, height: 5 }, shadowRadius: 12, elevation: 8 },
  signBlock: { gap: 12 },
  message: { fontFamily: signFont.bold, fontSize: 24, lineHeight: 30 },
  turn: { flexDirection: "row", alignItems: "center", gap: 16 },
  distance: { fontFamily: signFont.heavy, fontSize: 42, lineHeight: 50, paddingTop: 4, marginBottom: -2 },
  instruction: { fontFamily: signFont.bold, fontSize: 20, lineHeight: 25 },
  then: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  side: { position: "absolute", right: 14, gap: 12 },
  bottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 14,
    paddingHorizontal: 16,
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 14,
    elevation: 12,
  },
  eta: { flexDirection: "row", alignItems: "center", gap: 8 },
  etaStacked: { gap: 10 },
  etaActions: { flexDirection: "row", gap: 8 },
  minutes: { fontSize: 28, lineHeight: 34, fontWeight: "700", fontVariant: ["tabular-nums"] },
  arrived: { gap: 14 },
  summary: { paddingHorizontal: 6 },
});

export default NavigationView;
