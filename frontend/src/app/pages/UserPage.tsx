import React, { useCallback, useState } from "react";
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import * as SecureStore from "expo-secure-store";
import { ImagePickerResponse, launchCamera, launchImageLibrary } from "react-native-image-picker";
import type { RootStackParamList } from "..";
import FetchableImage from "@/components/FetchableImage";
import OfflineBanner from "@/components/OfflineBanner";
import { TAB_BAR_HEIGHT } from "@/components/TabBar";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import { Row, Section } from "@/components/ui/List";
import { type, useTheme } from "@/constants/theme";
import { useConnectivity } from "@/context/ConnectivityProvider";
import { useUserContext } from "@/context/UserProvider";
import type { RouteItem } from "@/types/routes";
import { API_URL, fetchData, logoutUser, refreshAccessToken, uploadFile } from "@/utils/apiHelper";
import { formatKm } from "@/utils/format";
import { loadCurrentUser } from "@/utils/session";

const PHOTO = { mediaType: "photo", maxWidth: 1200, maxHeight: 1200, quality: 0.8 } as const;

const UserPage: React.FC<StackScreenProps<RootStackParamList, "User">> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { userData, setUserData } = useUserContext();
  const { isConnected, forceOffline, resetToActual } = useConnectivity();
  const [routes, setRoutes] = useState<RouteItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    loadCurrentUser().then(setUserData).catch(() => {});
    fetchData(`${API_URL}api/auth/routes/`)
      .then(setRoutes)
      .catch(() => {
        setFailed(true);
        setRoutes((current) => current ?? []);
      });
  }, [setUserData]);

  useFocusEffect(load);

  const leave = async () => {
    await logoutUser();
    setUserData(null);
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  const savePhoto = async ({ assets, didCancel, errorCode }: ImagePickerResponse) => {
    if (didCancel) return;
    const uri = assets?.[0]?.uri;
    if (errorCode || !uri) {
      Alert.alert("Photo not available", "Check that WalkSafe can use your camera and photos in Settings.");
      return;
    }
    setUploading(true);
    try {
      await refreshAccessToken();
      const form = new FormData();
      form.append("photo", { uri, name: uri.split("/").pop() || "profile.jpg", type: "image/jpeg" } as any);
      const user: any = await uploadFile(`${API_URL}api/auth/user/`, form);
      setUserData((current) => ({ ...current, photo: user.photo }));
    } catch {
      Alert.alert("Photo not saved", "Check your connection and try again.");
    } finally {
      setUploading(false);
    }
  };

  const changePhoto = () => {
    const choose = () => launchImageLibrary(PHOTO, savePhoto);
    const take = () => launchCamera(PHOTO, savePhoto);
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ["Cancel", "Take a photo", "Choose from library"], cancelButtonIndex: 0, userInterfaceStyle: theme.scheme },
        (index) => (index === 1 ? take() : index === 2 ? choose() : undefined)
      );
    } else {
      Alert.alert("Profile photo", undefined, [
        { text: "Cancel", style: "cancel" },
        { text: "Take a photo", onPress: take },
        { text: "Choose from library", onPress: choose },
      ]);
    }
  };

  const confirmLogout = () =>
    Alert.alert("Log out?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", onPress: leave },
    ]);

  const deleteAccount = async () => {
    try {
      await refreshAccessToken();
      const token = await SecureStore.getItemAsync("accessToken");
      const response = await fetch(`${API_URL}api/auth/user/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(`Delete failed (${response.status})`);
      await leave();
    } catch {
      Alert.alert("Account not deleted", "Check your connection and try again.");
    }
  };

  const confirmDelete = () =>
    Alert.alert("Delete your account?", "This also deletes your routes and reviews. It can't be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete account", style: "destructive", onPress: deleteAccount },
    ]);

  const stats = userData?.statistics;

  return (
    <ScrollView
      style={{ backgroundColor: theme.ground }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingHorizontal: 16,
        paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24,
      }}
    >
      <View style={styles.header}>
        <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel="Change profile photo">
          <FetchableImage
            imageUrl={userData?.photo || null}
            defaultImage={require("../../assets/default-user.png")}
            style={styles.photo}
          />
          <View style={[styles.badge, { backgroundColor: theme.tint, borderColor: theme.ground }]}>
            {uploading ? (
              <ActivityIndicator size="small" color={theme.onTint} />
            ) : (
              <Icon name="camera" size={14} color={theme.onTint} />
            )}
          </View>
        </Pressable>
        <View style={styles.identity}>
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={[type.title1, { color: theme.ink }]}>
            {userData?.username ?? "Profile"}
          </Text>
          <Text numberOfLines={1} style={[type.subhead, { color: theme.inkMuted }]}>
            {userData?.email}
          </Text>
        </View>
      </View>

      <View style={styles.banner}>
        <OfflineBanner message="You're offline. Changes need a connection." />
      </View>

      <Section title="Your routes">
        {routes === null ? (
          <ActivityIndicator color={theme.tint} style={styles.loading} />
        ) : routes.length > 0 ? (
          routes.map((item) => (
            <Row
              key={item.id}
              icon={item.visibility === "public" ? "globe" : "lock"}
              title={item.title?.trim() || "Untitled route"}
              subtitle={[formatKm(item.distance), item.visibility === "public" ? "Public" : "Only you"].filter(Boolean).join(", ")}
              onPress={() => navigation.navigate("RouteView", { routeData: item })}
              chevron
            />
          ))
        ) : failed ? (
          <EmptyState icon="warning" title="Routes didn't load" message="Check your connection." action={{ title: "Try again", onPress: load }} />
        ) : (
          <EmptyState
            icon="walk"
            title="No routes yet"
            message="Every walk you plan is saved here."
            action={{ title: "Plan a walk", onPress: () => navigation.navigate("Search") }}
          />
        )}
      </Section>

      {stats && (
        <Section title="Totals">
          <Row title="Distance planned" value={formatKm(stats.total_distance) ?? "0 km"} />
          <Row title="Public routes" value={String(stats.public_routes ?? 0)} />
          <Row title="Reviews written" value={String(stats.reviews ?? 0)} />
          <Row title="Rating of your routes" value={stats.average_received_rating ?? "None yet"} />
        </Section>
      )}

      <Section title="Account">
        <Row title="Log out" onPress={confirmLogout} />
        <Row title="Delete account" destructive onPress={confirmDelete} />
      </Section>

      {__DEV__ && (
        <Section title="Developer">
          <Row
            title={isConnected ? "Simulate being offline" : "Use the real connection"}
            onPress={isConnected ? forceOffline : resetToActual}
          />
        </Section>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 20 },
  photo: { width: 76, height: 76, borderRadius: 38 },
  badge: {
    position: "absolute",
    right: -4,
    bottom: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  identity: { flex: 1, gap: 2 },
  banner: { marginBottom: 12 },
  loading: { paddingVertical: 28 },
});

export default UserPage;
