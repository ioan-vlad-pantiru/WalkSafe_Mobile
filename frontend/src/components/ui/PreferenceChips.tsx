import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { type, useTheme } from "@/constants/theme";
import { tagInfo } from "@/utils/tags";
import Icon from "./Icon";

export type Tag = { id: number; name: string };

type PreferenceChipsProps = {
  tags: Tag[];
  selected: number[];
  onToggle: (id: number) => void;
  disabled?: boolean;
};

export const PreferenceChips: React.FC<PreferenceChipsProps> = ({ tags, selected, onToggle, disabled }) => {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {tags.map((tag) => {
        const { label, icon } = tagInfo(tag.name);
        const on = selected.includes(tag.id);
        const color = on ? theme.onTint : theme.ink;
        return (
          <Pressable
            key={tag.id}
            disabled={disabled}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onToggle(tag.id);
            }}
            accessibilityRole="checkbox"
            accessibilityLabel={label}
            accessibilityState={{ checked: on, disabled }}
            style={[styles.chip, { backgroundColor: on ? theme.tint : theme.fill, opacity: disabled ? 0.5 : 1 }]}
          >
            <Icon name={on ? "check" : icon} size={16} color={color} />
            <Text style={[type.subhead, { color, fontWeight: "600" }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

/** Read-only list of what a route was chosen for. */
export const TagRow: React.FC<{ tags?: string[] }> = ({ tags }) => {
  const theme = useTheme();
  if (!tags?.length) return null;
  return (
    <View style={styles.tags}>
      {tags.map((name) => {
        const { label, icon } = tagInfo(name);
        return (
          <View key={name} style={styles.tag}>
            <Icon name={icon} size={14} color={theme.tint} />
            <Text style={[type.footnote, { color: theme.inkMuted }]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 44, paddingHorizontal: 14, borderRadius: 22 },
  tags: { flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 4 },
  tag: { flexDirection: "row", alignItems: "center", gap: 5 },
});
