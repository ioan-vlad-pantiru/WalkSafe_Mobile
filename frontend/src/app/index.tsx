import React, { useEffect, useState } from "react";
import { StatusBar, View } from "react-native";
import { createStackNavigator } from "@react-navigation/stack";
import { NavigationContainer } from "@react-navigation/native";
import { useFonts } from "expo-font";
import { Overpass_700Bold, Overpass_800ExtraBold } from "@expo-google-fonts/overpass";
import MapboxGL from "@rnmapbox/maps";

import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import HomePage from "./pages/HomePage";
import UserPage from "./pages/UserPage";
import NavigationView from "./pages/NavigationView";
import RouteView from "./pages/RouteView";
import SearchPage from "./pages/SearchPage";
import ExplorePage from "./pages/ExplorePage";
import TabBar from "@/components/TabBar";
import { UserProvider } from "@/context/UserProvider";
import { ConnectivityProvider } from "@/context/ConnectivityProvider";
import { useTheme } from "@/constants/theme";
import { initDatabase } from "@/services/database";
import { mapboxToken } from "@/utils/apiHelper";
import type { RouteItem } from "@/types/routes";
import type { Coordinates } from "@/utils/walkingRoute";

MapboxGL.setAccessToken(mapboxToken);

export type Place = Coordinates & { name: string; address?: string };

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Home:
    | {
        /** Where the user wants to go. */
        destination?: Place;
        /** Several branches of one chain to choose from. */
        choices?: Place[];
        /** A saved route to show, instead of planning a new one. */
        waypoints?: Coordinates[];
      }
    | undefined;
  User: undefined;
  Search: undefined;
  NavigationView: { waypoints: Coordinates[]; destinationName: string };
  Explore: undefined;
  RouteView: { routeData: Pick<RouteItem, "id" | "title"> };
};

const Stack = createStackNavigator<RootStackParamList>();

const App = () => {
  const theme = useTheme();
  const [databaseReady, setDatabaseReady] = useState(false);
  const [fontsLoaded, fontError] = useFonts({ Overpass_700Bold, Overpass_800ExtraBold });

  useEffect(() => {
    initDatabase()
      .catch((error: unknown) => console.error("Database initialization failed:", error))
      .finally(() => setDatabaseReady(true));
  }, []);

  if (!databaseReady || (!fontsLoaded && !fontError)) {
    return <View style={{ flex: 1, backgroundColor: theme.ground }} />;
  }

  return (
    <ConnectivityProvider>
      <UserProvider>
        <NavigationContainer>
          <StatusBar barStyle={theme.scheme === "dark" ? "light-content" : "dark-content"} />
          <View style={{ flex: 1, backgroundColor: theme.ground }}>
            <Stack.Navigator
              initialRouteName="Login"
              screenOptions={{
                headerShown: false,
                cardStyle: { backgroundColor: theme.ground },
                headerStyle: { backgroundColor: theme.ground },
                headerShadowVisible: false,
                headerTintColor: theme.tint,
                headerTitleStyle: { color: theme.ink, fontSize: 17, fontWeight: "600" },
                headerTitleAllowFontScaling: false,
                headerBackTitle: "Back",
              }}
            >
              <Stack.Screen name="Login" component={LoginPage} options={{ animationEnabled: false }} />
              <Stack.Screen name="Register" component={RegisterPage} />
              {/* Tabs switch without a push animation, like a native tab bar. */}
              <Stack.Screen
                name="Home"
                component={HomePage}
                options={{ animationEnabled: false, gestureEnabled: false }}
              />
              <Stack.Screen
                name="Explore"
                component={ExplorePage}
                options={{ animationEnabled: false, gestureEnabled: false }}
              />
              <Stack.Screen
                name="User"
                component={UserPage}
                options={{ animationEnabled: false, gestureEnabled: false }}
              />
              <Stack.Screen name="Search" component={SearchPage} />
              <Stack.Screen
                name="RouteView"
                component={RouteView}
                options={{ headerShown: true, title: "Route" }}
              />
              <Stack.Screen name="NavigationView" component={NavigationView} options={{ gestureEnabled: false }} />
            </Stack.Navigator>
            <TabBar />
          </View>
        </NavigationContainer>
      </UserProvider>
    </ConnectivityProvider>
  );
};

export default App;
