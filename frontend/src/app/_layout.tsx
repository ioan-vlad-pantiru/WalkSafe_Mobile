import { Slot } from "expo-router";

// Without a layout, Expo Router wraps every screen in its own safe area,
// which shows as white bars above and below the app.
export default function RootLayout() {
  return <Slot />;
}
