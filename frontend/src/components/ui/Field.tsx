import React, { forwardRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { radius, type, useTheme } from "@/constants/theme";

type FieldProps = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
};

const Field = forwardRef<TextInput, FieldProps>(({ label, error, hint, secureTextEntry, style, ...props }, ref) => {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  return (
    <View>
      <Text style={[type.subhead, styles.label, { color: theme.ink }]}>{label}</Text>
      <View
        style={[
          styles.box,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.danger : focused ? theme.tint : theme.separator,
          },
        ]}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          autoCapitalize="none"
          autoCorrect={false}
          selectionColor={theme.tint}
          placeholderTextColor={theme.inkMuted}
          {...props}
          secureTextEntry={secureTextEntry && !revealed}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[styles.input, { color: theme.ink }, style]}
        />
        {secureTextEntry && (
          <Pressable
            onPress={() => setRevealed((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
            style={styles.reveal}
          >
            <Text style={[type.subhead, { color: theme.tint, fontWeight: "600" }]}>
              {revealed ? "Hide" : "Show"}
            </Text>
          </Pressable>
        )}
      </View>
      {(error || hint) && (
        <Text
          accessibilityLiveRegion="polite"
          style={[type.footnote, styles.note, { color: error ? theme.danger : theme.inkMuted }]}
        >
          {error || hint}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  label: { fontWeight: "600", marginBottom: 6 },
  box: { flexDirection: "row", alignItems: "center", borderRadius: radius.m, borderWidth: 1.5, minHeight: 52 },
  // No lineHeight here: iOS shifts single-line input text when one is set.
  input: { flex: 1, fontSize: 17, paddingHorizontal: 14, paddingVertical: 13 },
  reveal: { minWidth: 60, minHeight: 44, alignItems: "center", justifyContent: "center" },
  note: { marginTop: 6 },
});

export default Field;
