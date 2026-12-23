import React from "react";
import { Image, KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { signFont, useTheme } from "@/constants/theme";
import Sign from "./ui/Sign";
import TrailScene from "./TrailScene";

type AuthLayoutProps = { sceneHeight?: number; children: React.ReactNode };

const AuthLayout: React.FC<AuthLayoutProps> = ({ sceneHeight = 300, children }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.fill, { backgroundColor: theme.ground }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        bounces={false}
      >
        <TrailScene height={sceneHeight + insets.top} />
        <View style={[styles.signSlot, { top: insets.top + 14 }]}>
          <Sign contentStyle={styles.sign}>
            <View style={[styles.plate, { backgroundColor: theme.signText }]}>
              <Image source={require("../assets/logo.png")} style={styles.logo} />
            </View>
            <Text maxFontSizeMultiplier={1.2} style={[styles.name, { color: theme.signText }]}>
              WalkSafe
            </Text>
          </Sign>
        </View>
        <View style={styles.form}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  signSlot: { position: "absolute", left: 20 },
  sign: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 9, paddingHorizontal: 11, paddingRight: 18 },
  plate: { width: 46, height: 46, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  logo: { width: 38, height: 38, resizeMode: "contain" },
  name: { fontFamily: signFont.heavy, fontSize: 29, lineHeight: 36, paddingTop: 5 },
  form: { paddingHorizontal: 20, paddingTop: 24 },
});

export default AuthLayout;
