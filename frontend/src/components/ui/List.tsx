import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { radius, type, useTheme } from "@/constants/theme";
import Icon, { IconName } from "./Icon";

/** iOS inset grouped list section. */
export const Section: React.FC<{ title?: string; footer?: string; children: React.ReactNode }> = ({
  title,
  footer,
  children,
}) => {
  const theme = useTheme();
  const rows = React.Children.toArray(children);
  return (
    <View style={styles.section}>
      {title && (
        <Text accessibilityRole="header" style={[type.headline, styles.title, { color: theme.ink }]}>
          {title}
        </Text>
      )}
      <View style={[styles.group, { backgroundColor: theme.surface }]}>
        {rows.map((row, i) => (
          <React.Fragment key={i}>
            {i > 0 && <View style={[styles.separator, { backgroundColor: theme.separator }]} />}
            {row}
          </React.Fragment>
        ))}
      </View>
      {footer && <Text style={[type.footnote, styles.footer, { color: theme.inkMuted }]}>{footer}</Text>}
    </View>
  );
};

type RowProps = {
  title: string;
  subtitle?: string | null;
  value?: string | null;
  icon?: IconName;
  destructive?: boolean;
  onPress?: () => void;
  accessory?: React.ReactNode;
  chevron?: boolean;
  children?: React.ReactNode;
};

export const Row: React.FC<RowProps> = ({
  title,
  subtitle,
  value,
  icon,
  destructive,
  onPress,
  accessory,
  chevron,
  children,
}) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      // A row that only holds a control must not hide that control from VoiceOver.
      accessible={!!onPress || !accessory}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: theme.fill }]}
    >
      {icon && <Icon name={icon} size={20} color={destructive ? theme.danger : theme.tint} style={styles.icon} />}
      <View style={styles.text}>
        <Text style={[type.body, { color: destructive ? theme.danger : theme.ink }]} numberOfLines={2}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={[type.subhead, { color: theme.inkMuted }]} numberOfLines={2}>
            {subtitle}
          </Text>
        )}
        {children}
      </View>
      {!!value && (
        <Text style={[type.body, { color: theme.inkMuted, fontVariant: ["tabular-nums"] }]}>{value}</Text>
      )}
      {accessory}
      {chevron && <Icon name="forward" size={13} color={theme.inkMuted} />}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  section: { marginBottom: 28 },
  title: { marginBottom: 8, marginLeft: 4 },
  group: { borderRadius: radius.m, overflow: "hidden" },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  footer: { marginTop: 8, marginHorizontal: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, paddingHorizontal: 16, paddingVertical: 10 },
  icon: { width: 24 },
  text: { flex: 1, gap: 2 },
});
