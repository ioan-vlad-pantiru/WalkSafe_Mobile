import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useTheme } from "@/constants/theme";

type SignProps = { children: React.ReactNode; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle> };

/** The trail sign: a green panel with a painted line just inside its edge. */
const Sign: React.FC<SignProps> = ({ children, style, contentStyle }) => {
  const theme = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: theme.sign }, style]}>
      <View style={[styles.line, { borderColor: theme.signLine }, contentStyle]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  panel: { borderRadius: 18, padding: 5 },
  line: { borderRadius: 13, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 12 },
});

export default Sign;
