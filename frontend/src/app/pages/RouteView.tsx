import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import MapboxGL from "@rnmapbox/maps";
import type { RootStackParamList } from "..";
import FetchableImage from "@/components/FetchableImage";
import { RouteLine, TrailMark } from "@/components/MapPieces";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Field from "@/components/ui/Field";
import Icon from "@/components/ui/Icon";
import { Row, Section } from "@/components/ui/List";
import PageSheet from "@/components/ui/PageSheet";
import { PreferenceChips, Tag, TagRow } from "@/components/ui/PreferenceChips";
import Sign from "@/components/ui/Sign";
import { mapStyle, radius, signFont, type, useTheme } from "@/constants/theme";
import { useConnectivity } from "@/context/ConnectivityProvider";
import { useUserContext } from "@/context/UserProvider";
import { RouteDetails, toCoordinates } from "@/types/routes";
import { API_URL, fetchData } from "@/utils/apiHelper";
import { formatBackendDuration, formatDistance, formatDuration, formatKm } from "@/utils/format";
import { boundsOf, type Position } from "@/utils/routeProgress";
import { fetchWalkingRoute, WalkingRoute } from "@/utils/walkingRoute";

const Stars: React.FC<{ value: number }> = ({ value }) => {
  const theme = useTheme();
  return (
    <View style={styles.stars} accessible accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name={n <= value ? "star" : "starEmpty"} size={14} color={theme.tint} />
      ))}
    </View>
  );
};

const RouteView: React.FC<StackScreenProps<RootStackParamList, "RouteView">> = ({ route, navigation }) => {
  const { id } = route.params.routeData;
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isConnected } = useConnectivity();
  const { userData } = useUserContext();
  const camera = useRef<MapboxGL.Camera>(null);

  const [details, setDetails] = useState<RouteDetails | null>(null);
  const [walk, setWalk] = useState<WalkingRoute | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tags, setTags] = useState<Tag[]>([]);
  const [saving, setSaving] = useState(false);

  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [tagIds, setTagIds] = useState<number[]>([]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const data: RouteDetails = await fetchData(`${API_URL}api/auth/route/${id}/`);
      setDetails(data);
      fetchWalkingRoute(toCoordinates(data.route)).then(setWalk).catch(() => {});
    } catch {
      setFailed(true);
    }
  }, [id]);

  useEffect(() => {
    load();
    fetchData(`${API_URL}api/tags/displayable/`).then(setTags).catch(() => {});
  }, [load]);

  // Fitting before the map has its size would crop the route.
  useEffect(() => {
    if (!mapReady || !details) return;
    const line: Position[] = walk?.line ?? toCoordinates(details.route).map((p) => [p.longitude, p.latitude]);
    if (line.length < 2) return;
    const { ne, sw } = boundsOf(line);
    camera.current?.fitBounds(ne, sw, [62, 40, 24, 40], 0);
  }, [mapReady, details, walk]);

  if (failed && !details) {
    return (
      <View style={[styles.center, { backgroundColor: theme.ground }]}>
        <EmptyState icon="warning" title="Route didn't load" message="Check your connection." action={{ title: "Try again", onPress: load }} />
      </View>
    );
  }
  if (!details) {
    return (
      <View style={[styles.center, { backgroundColor: theme.ground }]}>
        <ActivityIndicator color={theme.tint} />
      </View>
    );
  }

  const points = toCoordinates(details.route);
  const line: Position[] = walk?.line ?? points.map((p) => [p.longitude, p.latitude]);
  const bounds = line.length > 1 ? boundsOf(line) : null;
  const name = details.title?.trim() || "Untitled route";
  const mine = !!userData?.username && userData.username === details.user?.username;
  const reviews = details.reviews ?? [];
  const duration = walk ? formatDuration(walk.duration) : formatBackendDuration(details.estimated_time);
  const distance = walk ? formatDistance(walk.distance) : formatKm(details.distance);

  const openEditor = () => {
    setTitle(details.title ?? "");
    setIsPublic(details.visibility === "public");
    setTagIds(tags.filter((t) => details.tags?.includes(t.name)).map((t) => t.id));
    setEditOpen(true);
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      await fetchData(`${API_URL}api/auth/route/${id}/`, {
        method: "PATCH",
        data: { title: title.trim(), visibility: isPublic ? "public" : "private", tag_ids: tagIds },
      });
      setEditOpen(false);
      await load();
    } catch {
      Alert.alert("Changes not saved", "Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const sendReview = async () => {
    setSaving(true);
    try {
      await fetchData(`${API_URL}api/auth/review/`, {
        method: "POST",
        data: { route: id, rating, description: reviewText.trim() },
      });
      setReviewOpen(false);
      setRating(0);
      setReviewText("");
      await load();
    } catch (error: any) {
      const detail = error.response?.data?.detail ?? error.response?.data?.non_field_errors?.[0];
      Alert.alert("Review not sent", detail ?? "Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.fill, { backgroundColor: theme.ground }]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}>
        {bounds && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show this route on the map"
            onPress={() =>
              navigation.navigate("Home", {
                destination: { ...points[points.length - 1], name },
                choices: undefined,
                waypoints: points,
              })
            }
            style={styles.mapFrame}
          >
            <View pointerEvents="none" style={styles.fill}>
              <MapboxGL.MapView
                style={styles.fill}
                styleURL={mapStyle[theme.scheme]}
                scaleBarEnabled={false}
                onDidFinishLoadingMap={() => setMapReady(true)}
              >
                <MapboxGL.Camera
                  ref={camera}
                  defaultSettings={{
                    centerCoordinate: [(bounds.ne[0] + bounds.sw[0]) / 2, (bounds.ne[1] + bounds.sw[1]) / 2],
                    zoomLevel: 12,
                  }}
                />
                <RouteLine line={line} />
                <TrailMark id="end" coordinate={line[line.length - 1]} />
              </MapboxGL.MapView>
            </View>
          </Pressable>
        )}

        <Sign style={styles.sign}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} style={[styles.name, { color: theme.signText }]}>
            {name}
          </Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.figures, { color: theme.signText }]}>
            {duration}
            <Text style={{ color: theme.signTextMuted }}>{`   ${distance ?? ""}`}</Text>
          </Text>
        </Sign>

        <View style={styles.facts}>
          <View style={styles.author}>
            <FetchableImage
              imageUrl={details.user?.photo ?? null}
              defaultImage={require("../../assets/default-user.png")}
              style={styles.avatar}
            />
            <Text style={[type.subhead, styles.fill, { color: theme.inkMuted }]}>
              {mine ? (details.visibility === "public" ? "Your route, public" : "Your route, only visible to you") : `By ${details.user?.username ?? "a walker"}`}
            </Text>
            {mine && (
              <Pressable onPress={openEditor} accessibilityRole="button" style={styles.edit}>
                <Text style={[type.headline, { color: theme.tint }]}>Edit</Text>
              </Pressable>
            )}
          </View>
          <TagRow tags={details.tags} />
        </View>

        <Section title={details.average_rating ? `Reviews, ${Number(details.average_rating).toFixed(1)} out of 5` : "Reviews"}>
          {reviews.length > 0 ? (
            reviews.map((review) => (
              <View key={review.id} style={styles.review}>
                <View style={styles.reviewTop}>
                  <Text numberOfLines={1} style={[type.headline, styles.fill, { color: theme.ink }]}>
                    {review.user?.username ?? "A walker"}
                  </Text>
                  <Stars value={review.rating} />
                </View>
                {!!review.description && <Text style={[type.body, { color: theme.ink }]}>{review.description}</Text>}
                <View style={styles.reviewTop}>
                  <Text style={[type.footnote, styles.fill, { color: theme.inkMuted }]}>
                    {review.created_at ? new Date(review.created_at).toLocaleDateString() : ""}
                  </Text>
                  {!!review.votes && (
                    <View style={styles.stars}>
                      <Icon name="thumbsUp" size={13} color={theme.inkMuted} />
                      <Text style={[type.footnote, { color: theme.inkMuted }]}>{review.votes}</Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          ) : (
            <EmptyState icon="star" title="No reviews yet" message={mine ? "Reviews from other walkers show up here." : "Walked it? Tell others what it was like."} />
          )}
          {!mine && <Row icon="edit" title="Write a review" onPress={() => setReviewOpen(true)} />}
        </Section>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: theme.separator, paddingBottom: insets.bottom + 8 }]}>
        <Button
          kind="trail"
          icon="walk"
          title={isConnected ? "Start walking" : "Directions need a connection"}
          disabled={!isConnected || points.length < 2}
          onPress={() => navigation.navigate("NavigationView", { waypoints: points, destinationName: name })}
        />
      </View>

      <PageSheet
        visible={reviewOpen}
        title="Your review"
        closeTitle="Cancel"
        onClose={() => setReviewOpen(false)}
        action={{ title: saving ? "Sending" : "Send", onPress: sendReview, disabled: rating === 0 || saving }}
      >
        <View style={styles.pick} accessibilityRole="adjustable" accessibilityLabel="Rating" accessibilityValue={{ min: 0, max: 5, now: rating }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable
              key={n}
              onPress={() => setRating(n)}
              accessibilityRole="button"
              accessibilityLabel={`${n} ${n === 1 ? "star" : "stars"}`}
              style={styles.pickStar}
            >
              <Icon name={n <= rating ? "star" : "starEmpty"} size={36} color={theme.tint} />
            </Pressable>
          ))}
        </View>
        <TextInput
          value={reviewText}
          onChangeText={setReviewText}
          multiline
          maxLength={500}
          placeholder="What was the walk like? Lighting, noise, shade, anything others should know."
          placeholderTextColor={theme.inkMuted}
          selectionColor={theme.tint}
          accessibilityLabel="Review text, optional"
          style={[styles.reviewInput, { backgroundColor: theme.surface, color: theme.ink }]}
        />
      </PageSheet>

      <PageSheet
        visible={editOpen}
        title="Edit route"
        closeTitle="Cancel"
        onClose={() => setEditOpen(false)}
        action={{ title: saving ? "Saving" : "Save", onPress: saveEdit, disabled: !title.trim() || saving }}
      >
        <View style={styles.form}>
          <Field label="Name" value={title} onChangeText={setTitle} maxLength={100} autoCapitalize="sentences" />
          <View style={styles.formGroup}>
            <Text style={[type.subhead, styles.formLabel, { color: theme.ink }]}>Good for</Text>
            <PreferenceChips
              tags={tags}
              selected={tagIds}
              onToggle={(tag) => setTagIds((all) => (all.includes(tag) ? all.filter((x) => x !== tag) : [...all, tag]))}
            />
          </View>
          <Section footer="Public routes show where they start and end. Keep it private if it begins at your home.">
            <Row
              title="Public"
              accessory={
                <Switch
                  value={isPublic}
                  onValueChange={setIsPublic}
                  trackColor={{ true: theme.scheme === "dark" ? "#2E855B" : theme.tint }}
                  accessibilityLabel="Make this route public"
                />
              }
            />
          </Section>
        </View>
      </PageSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, justifyContent: "center" },
  mapFrame: { height: 270, borderRadius: radius.l, overflow: "hidden" },
  sign: { marginTop: 12 },
  name: { fontFamily: signFont.bold, fontSize: 24, lineHeight: 30 },
  figures: { fontFamily: signFont.heavy, fontSize: 26, lineHeight: 32, marginTop: 2 },
  facts: { gap: 10, marginTop: 14, marginBottom: 28, paddingHorizontal: 4 },
  author: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  avatar: { width: 30, height: 30, borderRadius: 15 },
  edit: { minWidth: 44, minHeight: 44, alignItems: "flex-end", justifyContent: "center" },
  review: { padding: 16, gap: 6 },
  reviewTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  stars: { flexDirection: "row", alignItems: "center", gap: 3 },
  footer: { paddingTop: 10, paddingHorizontal: 16, borderTopWidth: StyleSheet.hairlineWidth },
  pick: { flexDirection: "row", justifyContent: "center", gap: 6, marginBottom: 20 },
  pickStar: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
  reviewInput: { minHeight: 150, borderRadius: radius.m, padding: 14, fontSize: 17, textAlignVertical: "top" },
  form: { gap: 24 },
  formGroup: { gap: 10 },
  formLabel: { fontWeight: "600" },
});

export default RouteView;
