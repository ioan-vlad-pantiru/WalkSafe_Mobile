import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { radius, type, useTheme } from "@/constants/theme";
import { useConnectivity } from "@/context/ConnectivityProvider";
import Icon from "./ui/Icon";

const OfflineBanner: React.FC<{ message?: string }> = ({ message = "You're offline. Showing saved routes." }) => {
  const { isConnected, isInternetReachable } = useConnectivity();
  const theme = useTheme();
  if (isConnected && isInternetReachable) return null;
  return (
    <View accessibilityLiveRegion="polite" style={[styles.banner, { backgroundColor: theme.raised }]}>
      <Icon name="offline" size={17} color={theme.danger} />
      <Text style={[type.subhead, styles.text, { color: theme.ink }]}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: radius.m },
  text: { flex: 1 },
});

export default OfflineBanner;
