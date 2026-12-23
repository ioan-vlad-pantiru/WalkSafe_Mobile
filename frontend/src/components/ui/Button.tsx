import React from "react";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { radius, type, useTheme } from "@/constants/theme";
import Icon, { IconName } from "./Icon";

type ButtonProps = {
  title: string;
  onPress: () => void;
  /** `trail` is only for following a route. */
  kind?: "primary" | "trail" | "quiet" | "danger";
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  kind = "primary",
  icon,
  loading = false,
  disabled = false,
  style,
  testID,
}) => {
  const theme = useTheme();
  const [background, color] = {
    primary: [theme.tint, theme.onTint],
    trail: [theme.trail, theme.onTrail],
    quiet: [theme.fill, theme.ink],
    danger: [theme.fill, theme.danger],
  }[kind];
  const inactive = disabled || loading;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {icon && <Icon name={icon} size={19} color={color} />}
          <Text maxFontSizeMultiplier={1.6} style={[type.headline, styles.title, { color }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.m,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  title: { textAlign: "center", flexShrink: 1 },
});

export default Button;
