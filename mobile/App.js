import { View, ActivityIndicator, Image } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  createBottomTabNavigator,
  BottomTabBar,
} from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { PlayerProvider } from "./src/context/PlayerContext";
import MiniPlayer from "./src/components/MiniPlayer";

import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import HomeScreen from "./src/screens/HomeScreen";
import SearchScreen from "./src/screens/SearchScreen";
import LibraryScreen from "./src/screens/LibraryScreen";
import JamRoomScreen from "./src/screens/JamRoomScreen";
import PlaylistDetailScreen from "./src/screens/PlaylistDetailScreen";
import NowPlayingScreen from "./src/screens/NowPlayingScreen";
import { COLORS } from "./src/constants/theme";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const KazeonTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.bg,
    card: COLORS.bgDark,
    border: COLORS.border,
    primary: COLORS.accent,
    text: "#ffffff",
  },
};

const MainTabs = ({ navigation }) => (
  <Tab.Navigator
    tabBar={(props) => (
      <View style={{ backgroundColor: COLORS.bgDark }}>
        <MiniPlayer onOpen={() => navigation.navigate("NowPlaying")} />
        <BottomTabBar {...props} />
      </View>
    )}
    screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: "#ffffff",
      tabBarInactiveTintColor: COLORS.muted,
      tabBarStyle: {
        backgroundColor: COLORS.bgDark,
        borderTopColor: COLORS.border,
        height: 60,
        paddingBottom: 6,
      },
      tabBarIcon: ({ color, size, focused }) => {
        const icons = {
          Home: focused ? "home" : "home-outline",
          Search: focused ? "search" : "search-outline",
          Jam: focused ? "radio" : "radio-outline",
          Library: focused ? "library" : "library-outline",
        };
        return <Ionicons name={icons[route.name]} size={size} color={color} />;
      },
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="Search" component={SearchScreen} />
    <Tab.Screen name="Jam" component={JamRoomScreen} />
    <Tab.Screen name="Library" component={LibraryScreen} />
  </Tab.Navigator>
);

const RootNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#000000",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Image
          source={require("./assets/icon.png")}
          style={{ width: 120, height: 120, borderRadius: 28, marginBottom: 20 }}
        />
        <ActivityIndicator size="small" color={COLORS.accent} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen
            name="PlaylistDetail"
            component={PlaylistDetailScreen}
          />
          <Stack.Screen
            name="NowPlaying"
            component={NowPlayingScreen}
            options={{
              presentation: "modal",
              animation: "slide_from_bottom",
            }}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <PlayerProvider>
          <NavigationContainer theme={KazeonTheme}>
            <StatusBar style="light" />
            <RootNavigator />
          </NavigationContainer>
        </PlayerProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}