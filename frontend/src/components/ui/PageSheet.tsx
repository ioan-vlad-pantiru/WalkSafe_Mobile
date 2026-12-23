import React from "react";
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { type, useTheme } from "@/constants/theme";

type PageSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  closeTitle?: string;
  action?: { title: string; onPress: () => void; disabled?: boolean };
  children: React.ReactNode;
};

/** The system's own sheet, with swipe to dismiss. */
const PageSheet: React.FC<PageSheetProps> = ({ visible, title, onClose, closeTitle = "Done", action, children }) => {
  const theme = useTheme();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: theme.ground }]}>
        <View style={styles.bar}>
          <Pressable onPress={onClose} accessibilityRole="button" style={styles.barButton}>
            <Text style={[type.body, { color: theme.tint }]}>{closeTitle}</Text>
          </Pressable>
          <Text accessibilityRole="header" style={[type.headline, styles.barTitle, { color: theme.ink }]} numberOfLines={1}>
            {title}
          </Text>
          <View style={[styles.barButton, styles.barEnd]}>
            {action && (
              <Pressable
                onPress={action.onPress}
                disabled={action.disabled}
                accessibilityRole="button"
                accessibilityState={{ disabled: action.disabled }}
                style={{ opacity: action.disabled ? 0.4 : 1 }}
              >
                <Text style={[type.headline, { color: theme.tint }]}>{action.title}</Text>
              </Pressable>
            )}
          </View>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 10, minHeight: 58 },
  barButton: { minWidth: 72, minHeight: 44, justifyContent: "center" },
  barEnd: { alignItems: "flex-end" },
  barTitle: { flex: 1, textAlign: "center" },
  content: { padding: 20, paddingBottom: 48 },
});

export default PageSheet;
