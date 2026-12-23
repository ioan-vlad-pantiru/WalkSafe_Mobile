import React from "react";
import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";
import { useTheme } from "@/constants/theme";
import Icon, { IconName } from "./Icon";

type IconButtonProps = {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** Lifts the button off the map. */
  floating?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

const IconButton: React.FC<IconButtonProps> = ({ icon, label, onPress, floating, color, style }) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.button,
        floating
          ? [styles.floating, { backgroundColor: theme.raised, shadowOpacity: theme.shadow }]
          : { backgroundColor: theme.fill },
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      <Icon name={icon} size={floating ? 21 : 17} color={color ?? theme.tint} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  floating: {
    width: 48,
    height: 48,
    borderRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 5,
  },
});

export default IconButton;
