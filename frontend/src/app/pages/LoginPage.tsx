import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { StackScreenProps } from "@react-navigation/stack";
import type { RootStackParamList } from "../index";
import AuthLayout from "@/components/AuthLayout";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import { type, useTheme } from "@/constants/theme";
import { useUserContext } from "@/context/UserProvider";
import { restoreSession, signIn } from "@/utils/session";

const LoginPage: React.FC<StackScreenProps<RootStackParamList, "Login">> = ({ navigation }) => {
  const theme = useTheme();
  const { setUserData } = useUserContext();
  const passwordRef = useRef<TextInput>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState({ username: false, password: false });
  const [restoring, setRestoring] = useState(true);
  const [loading, setLoading] = useState(false);

  const enter = (user: any) => {
    setUserData(user);
    navigation.reset({ index: 0, routes: [{ name: "Home" }] });
  };

  useEffect(() => {
    let active = true;
    restoreSession().then((user) => {
      if (!active) return;
      if (user) enter(user);
      else setRestoring(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const logIn = async () => {
    const empty = { username: !username.trim(), password: !password };
    setMissing(empty);
    setError(null);
    if (empty.username || empty.password) return;

    setLoading(true);
    try {
      enter(await signIn(username.trim(), password));
    } catch (e: any) {
      setError(e.message);
      setLoading(false);
    }
  };

  if (restoring) {
    return (
      <View style={[styles.restoring, { backgroundColor: theme.ground }]}>
        <ActivityIndicator color={theme.tint} accessibilityLabel="Loading" />
      </View>
    );
  }

  return (
    <AuthLayout>
      <Text accessibilityRole="header" style={[type.title1, { color: theme.ink }]}>
        Log in
      </Text>
      <View style={styles.fields}>
        <Field
          label="Username"
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            setMissing((m) => ({ ...m, username: false }));
          }}
          error={missing.username ? "Enter your username." : null}
          textContentType="username"
          autoComplete="username"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
          blurOnSubmit={false}
        />
        <Field
          ref={passwordRef}
          label="Password"
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setMissing((m) => ({ ...m, password: false }));
            setError(null);
          }}
          error={missing.password ? "Enter your password." : error}
          secureTextEntry
          textContentType="password"
          autoComplete="current-password"
          returnKeyType="go"
          onSubmitEditing={logIn}
        />
      </View>
      <Button title="Log in" onPress={logIn} loading={loading} />
      <Pressable onPress={() => navigation.navigate("Register")} accessibilityRole="button" style={styles.switch}>
        <Text style={[type.body, { color: theme.inkMuted }]}>
          New here? <Text style={{ color: theme.tint, fontWeight: "600" }}>Create an account</Text>
        </Text>
      </Pressable>
    </AuthLayout>
  );
};

const styles = StyleSheet.create({
  restoring: { flex: 1, alignItems: "center", justifyContent: "center" },
  fields: { gap: 16, marginTop: 18, marginBottom: 24 },
  switch: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 10 },
});

export default LoginPage;
