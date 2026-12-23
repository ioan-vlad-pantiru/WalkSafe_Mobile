import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation, useNavigationState } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { useTheme } from "@/constants/theme";
import Icon, { IconName } from "./ui/Icon";

export const TAB_BAR_HEIGHT = 52;

const TABS: { route: "Home" | "Explore" | "User"; label: string; icon: IconName }[] = [
  { route: "Home", label: "Map", icon: "map" },
  { route: "Explore", label: "Explore", icon: "explore" },
  { route: "User", label: "Profile", icon: "profile" },
];

const TabBar: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const current = useNavigationState((state) => state?.routes[state.index]);

  if (!current || !TABS.some((tab) => tab.route === current.name)) return null;
  // While planning a walk, the sheet takes the bottom of the screen.
  const params = current.params as { destination?: unknown } | undefined;
  if (current.name === "Home" && params?.destination) return null;

  return (
    <BlurView
      intensity={70}
      tint={theme.scheme === "dark" ? "systemChromeMaterialDark" : "systemChromeMaterialLight"}
      style={[
        styles.bar,
        { height: TAB_BAR_HEIGHT + insets.bottom, paddingBottom: insets.bottom, borderTopColor: theme.separator },
        { backgroundColor: theme.tabBar },
      ]}
    >
      <View accessibilityRole="tablist" style={styles.row}>
        {TABS.map((tab) => {
          const active = current.name === tab.route;
          const color = active ? theme.tint : theme.inkMuted;
          return (
            <Pressable
              key={tab.route}
              onPress={() => navigation.navigate(tab.route)}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }}
              style={styles.tab}
            >
              <Icon name={tab.icon} size={25} color={color} weight="medium" />
              <Text maxFontSizeMultiplier={1.2} style={[styles.label, { color }]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </BlurView>
  );
};

const styles = StyleSheet.create({
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flex: 1, flexDirection: "row" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3, paddingTop: 6 },
  label: { fontSize: 11, fontWeight: "600" },
});

export default TabBar;
