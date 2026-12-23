import React, { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import axios from "axios";
import type { StackScreenProps } from "@react-navigation/stack";
import type { RootStackParamList } from "../index";
import AuthLayout from "@/components/AuthLayout";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import { type, useTheme } from "@/constants/theme";
import { useUserContext } from "@/context/UserProvider";
import { API_URL } from "@/utils/apiHelper";
import { signIn } from "@/utils/session";

type Errors = { email?: string; username?: string; password?: string; form?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RegisterPage: React.FC<StackScreenProps<RootStackParamList, "Register">> = ({ navigation }) => {
  const theme = useTheme();
  const { setUserData } = useUserContext();
  const usernameRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  const clear = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));

  const createAccount = async () => {
    const found: Errors = {};
    if (!EMAIL.test(email.trim())) found.email = "Enter an email address like name@example.com.";
    if (!username.trim()) found.username = "Choose a username.";
    if (password.length < 8) found.password = "Use at least 8 characters.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const form = new FormData();
      form.append("email", email.trim());
      form.append("username", username.trim());
      form.append("password", password);
      await axios.post(`${API_URL}api/register/`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 15000,
      });
    } catch (e: any) {
      const data = e.response?.data;
      const first = (value: unknown) => (Array.isArray(value) ? value.join(" ") : undefined);
      const fromServer: Errors = {
        email: first(data?.email),
        username: first(data?.username),
        password: first(data?.password),
      };
      const known = fromServer.email || fromServer.username || fromServer.password;
      setErrors(
        known
          ? fromServer
          : {
              form: e.response
                ? "Your account couldn't be created. Try again in a moment."
                : "Can't reach WalkSafe. Check your connection and try again.",
            }
      );
      setLoading(false);
      return;
    }

    try {
      setUserData(await signIn(username.trim(), password));
      navigation.reset({ index: 0, routes: [{ name: "Home" }] });
    } catch {
      // The account exists, so the login screen is the right place to retry.
      navigation.navigate("Login");
    }
  };

  return (
    <AuthLayout sceneHeight={172}>
      <Text accessibilityRole="header" style={[type.title1, { color: theme.ink }]}>
        Create an account
      </Text>
      <View style={styles.fields}>
        <Field
          label="Email"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            clear("email");
          }}
          error={errors.email}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          returnKeyType="next"
          onSubmitEditing={() => usernameRef.current?.focus()}
          blurOnSubmit={false}
        />
        <Field
          ref={usernameRef}
          label="Username"
          value={username}
          onChangeText={(text) => {
            setUsername(text);
            clear("username");
          }}
          error={errors.username}
          hint="Shown on routes and reviews you make public."
          textContentType="username"
          autoComplete="username-new"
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
            clear("password");
          }}
          error={errors.password}
          hint="At least 8 characters."
          secureTextEntry
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={createAccount}
        />
      </View>
      {errors.form && (
        <Text accessibilityLiveRegion="polite" style={[type.subhead, styles.formError, { color: theme.danger }]}>
          {errors.form}
        </Text>
      )}
      <Button title="Create account" onPress={createAccount} loading={loading} />
      <Pressable onPress={() => navigation.navigate("Login")} accessibilityRole="button" style={styles.switch}>
        <Text style={[type.body, { color: theme.inkMuted }]}>
          Already have an account? <Text style={{ color: theme.tint, fontWeight: "600" }}>Log in</Text>
        </Text>
      </Pressable>
    </AuthLayout>
  );
};

const styles = StyleSheet.create({
  fields: { gap: 16, marginTop: 18, marginBottom: 24 },
  formError: { marginBottom: 14 },
  switch: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 10 },
});

export default RegisterPage;
