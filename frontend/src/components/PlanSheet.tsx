import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Place } from "@/app";
import { radius, signFont, type, useTheme } from "@/constants/theme";
import { formatClock, formatDistance, formatDuration } from "@/utils/format";
import type { Coordinates, WalkingRoute } from "@/utils/walkingRoute";
import Button from "./ui/Button";
import IconButton from "./ui/IconButton";
import { PreferenceChips, Tag } from "./ui/PreferenceChips";
import Sign from "./ui/Sign";

export type PlanState =
  | { status: "idle" }
  | { status: "loading"; saved?: boolean }
  | { status: "ready"; walk: WalkingRoute; points: Coordinates[] }
  | { status: "error"; message: string };

type PlanSheetProps = {
  destination: Place;
  /** Number of branches shown on the map, or 0. */
  choosing: number;
  plan: PlanState;
  tags: Tag[];
  preferences: number[];
  online: boolean;
  onTogglePreference: (id: number) => void;
  onFind: () => void;
  onCancel: () => void;
  onChange: () => void;
  onClose: () => void;
  onStart: (points: Coordinates[]) => void;
};

const PlanSheet: React.FC<PlanSheetProps> = (props) => {
  const { destination, choosing, plan, tags, preferences, online } = props;
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    setSlow(false);
    if (plan.status !== "loading") return;
    const timer = setTimeout(() => setSlow(true), 9000);
    return () => clearTimeout(timer);
  }, [plan.status]);

  return (
    <View
      style={[
        styles.sheet,
        { backgroundColor: theme.ground, paddingBottom: insets.bottom + 10, shadowOpacity: theme.shadow },
      ]}
    >
      <Sign contentStyle={styles.sign}>
        <View style={styles.signText}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.5}
            numberOfLines={2}
            style={[styles.name, { color: theme.signText }]}
          >
            {destination.name}
          </Text>
          {plan.status === "ready" ? (
            <Text maxFontSizeMultiplier={1.5} style={[styles.figures, { color: theme.signText }]}>
              {formatDuration(plan.walk.duration)}
              <Text style={{ color: theme.signTextMuted }}>{`   ${formatDistance(plan.walk.distance)}`}</Text>
            </Text>
          ) : (
            !!destination.address && (
              <Text numberOfLines={1} style={[type.subhead, { color: theme.signTextMuted }]}>
                {destination.address}
              </Text>
            )
          )}
        </View>
        <IconButton
          icon="close"
          label="Close"
          color={theme.signText}
          onPress={props.onClose}
          style={{ backgroundColor: "rgba(246,244,236,0.14)" }}
        />
      </Sign>

      {choosing > 0 ? (
        <Text style={[type.body, styles.message, { color: theme.ink }]}>
          {choosing} places found. Tap one on the map to walk there.
        </Text>
      ) : plan.status === "loading" ? (
        <View style={styles.block}>
          <View style={styles.progress} accessibilityLiveRegion="polite">
            <ActivityIndicator color={theme.tint} />
            <View style={styles.signText}>
              <Text style={[type.headline, { color: theme.ink }]}>
                {plan.saved ? "Opening the route" : slow ? "Still working on it" : "Planning your walk"}
              </Text>
              {!plan.saved && (
                <Text style={[type.subhead, { color: theme.inkMuted }]}>This usually takes 10 to 20 seconds.</Text>
              )}
            </View>
          </View>
          {!plan.saved && <Button kind="quiet" title="Cancel" onPress={props.onCancel} />}
        </View>
      ) : plan.status === "ready" ? (
        <View style={styles.block}>
          <Text style={[type.subhead, { color: theme.inkMuted }]}>
            Arrive around {formatClock(new Date(Date.now() + plan.walk.duration * 1000))} if you leave now.
          </Text>
          <View style={styles.actions}>
            <Button kind="quiet" title="Change" onPress={props.onChange} />
            <Button
              kind="trail"
              icon="walk"
              title="Start walking"
              disabled={!online}
              onPress={() => props.onStart(plan.points)}
              style={styles.grow}
            />
          </View>
        </View>
      ) : (
        <View style={styles.block}>
          {plan.status === "error" && (
            <Text accessibilityLiveRegion="polite" style={[type.subhead, { color: theme.danger }]}>
              {plan.message}
            </Text>
          )}
          {tags.length > 0 && (
            <View style={styles.preferences}>
              <Text style={[type.headline, { color: theme.ink }]}>Prefer a route with more</Text>
              <PreferenceChips tags={tags} selected={preferences} onToggle={props.onTogglePreference} />
            </View>
          )}
          <Button
            title={online ? "Find a route" : "You're offline"}
            onPress={props.onFind}
            disabled={!online}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sheet: {
    borderTopLeftRadius: radius.l,
    borderTopRightRadius: radius.l,
    paddingTop: 12,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 14,
    elevation: 12,
  },
  sign: { flexDirection: "row", alignItems: "center", gap: 12 },
  signText: { flex: 1, gap: 2 },
  name: { fontFamily: signFont.bold, fontSize: 22, lineHeight: 28 },
  figures: { fontFamily: signFont.heavy, fontSize: 26, lineHeight: 32, marginTop: 2 },
  message: { padding: 12 },
  block: { gap: 14, paddingHorizontal: 6, paddingTop: 16 },
  progress: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 48 },
  preferences: { gap: 10 },
  actions: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
});

export default PlanSheet;
