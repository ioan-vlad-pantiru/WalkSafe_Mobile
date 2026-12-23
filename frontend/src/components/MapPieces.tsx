import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MapboxGL from "@rnmapbox/maps";
import { type, useTheme } from "@/constants/theme";
import type { Position } from "@/utils/routeProgress";

const lineShape = (coordinates: Position[]): GeoJSON.Feature => ({
  type: "Feature",
  properties: {},
  geometry: { type: "LineString", coordinates },
});

/** The yellow trail line. `walked` is drawn quietly behind it. */
export const RouteLine: React.FC<{ line: Position[]; walked?: Position[] }> = ({ line, walked }) => {
  const theme = useTheme();
  const shape = useMemo(() => lineShape(line), [line]);
  const walkedShape = useMemo(() => (walked && walked.length > 1 ? lineShape(walked) : null), [walked]);
  return (
    <>
      {line.length > 1 && (
        <MapboxGL.ShapeSource id="route" shape={shape}>
          <MapboxGL.LineLayer
            id="routeCasing"
            style={{ lineColor: theme.trailCasing, lineWidth: 11, lineCap: "round", lineJoin: "round" }}
          />
          <MapboxGL.LineLayer
            id="routeTrail"
            aboveLayerID="routeCasing"
            style={{ lineColor: theme.trail, lineWidth: 6, lineCap: "round", lineJoin: "round" }}
          />
        </MapboxGL.ShapeSource>
      )}
      {walkedShape && (
        <MapboxGL.ShapeSource id="walked" shape={walkedShape}>
          <MapboxGL.LineLayer
            id="walkedLine"
            style={{ lineColor: theme.inkMuted, lineWidth: 6, lineOpacity: 0.7, lineCap: "round", lineJoin: "round" }}
          />
        </MapboxGL.ShapeSource>
      )}
    </>
  );
};

type TrailMarkProps = { id: string; coordinate: Position; label?: string; onPress?: () => void };

/** A painted trail mark on a post, standing on the destination. */
export const TrailMark: React.FC<TrailMarkProps> = ({ id, coordinate, label, onPress }) => {
  const theme = useTheme();
  return (
    <MapboxGL.MarkerView id={id} coordinate={coordinate} anchor={{ x: 0.5, y: 1 }} allowOverlap>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessibilityRole={onPress ? "button" : "image"}
        accessibilityLabel={label ?? "Destination"}
        style={styles.mark}
      >
        {label && (
          <View style={[styles.label, { backgroundColor: theme.raised }]}>
            <Text numberOfLines={1} style={[type.caption, { color: theme.ink }]}>
              {label}
            </Text>
          </View>
        )}
        <View style={[styles.plate, { backgroundColor: theme.signText, borderColor: theme.signDeep }]}>
          <View style={[styles.stripe, { backgroundColor: theme.trail }]} />
        </View>
        <View style={[styles.post, { backgroundColor: theme.signDeep }]} />
      </Pressable>
    </MapboxGL.MarkerView>
  );
};

const styles = StyleSheet.create({
  mark: { alignItems: "center", minWidth: 44 },
  label: { maxWidth: 140, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 4 },
  plate: { width: 30, height: 30, borderRadius: 6, borderWidth: 2, alignItems: "center", overflow: "hidden" },
  stripe: { width: 9, height: "100%" },
  post: { width: 4, height: 14, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
});
