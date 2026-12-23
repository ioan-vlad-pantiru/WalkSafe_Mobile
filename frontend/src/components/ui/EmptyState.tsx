import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { type, useTheme } from "@/constants/theme";
import Button from "./Button";
import Icon, { IconName } from "./Icon";

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message: string;
  action?: { title: string; onPress: () => void };
};

const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, message, action }) => {
  const theme = useTheme();
  return (
    <View style={styles.container}>
      <Icon name={icon} size={34} color={theme.inkMuted} />
      <Text style={[type.headline, styles.center, { color: theme.ink }]}>{title}</Text>
      <Text style={[type.subhead, styles.center, { color: theme.inkMuted }]}>{message}</Text>
      {action && <Button kind="quiet" title={action.title} onPress={action.onPress} style={styles.button} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: "center", paddingVertical: 40, paddingHorizontal: 32, gap: 6 },
  center: { textAlign: "center" },
  button: { marginTop: 12 },
});

export default EmptyState;
