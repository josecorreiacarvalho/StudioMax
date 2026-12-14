import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, card3D } from "../../lib/theme";
import { useWindowDimensions } from "react-native";

const screens = [
  {
    name: "video",
    title: "Vídeo",
    icon: "videocam",
    outline: "videocam-outline",
  },
  {
    name: "audio",
    title: "Áudio",
    icon: "musical-notes",
    outline: "musical-notes-outline",
  },
  {
    name: "index",
    title: "Início",
    icon: "grid",
    outline: "grid-outline",
  },
  {
    name: "arquivos",
    title: "Arquivos",
    icon: "folder",
    outline: "folder-outline",
  },
  {
    name: "settings",
    title: "Ajustes",
    icon: "settings",
    outline: "settings-outline",
  },
] as const;

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,

        tabBarStyle: {
          ...card3D,
          position: "absolute",
          left: 0,
          right: 0,
          marginHorizontal: 10,
          width: width - 20,
          bottom: insets.bottom + 8,
          height: 70,
          borderRadius: 24,
          backgroundColor: colors.tabBar,
          paddingTop: 8,
          paddingBottom: 8,
        },

        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: 10,
        },
      }}
    >
      {screens.map((screen) => (
        <Tabs.Screen
          key={screen.name}
          name={screen.name}
          options={{
            title: screen.title,
            tabBarIcon: ({ focused }) => (
              <Ionicons
                name={focused ? screen.icon : screen.outline}
                size={screen.name === "index" ? 29 : 24}
                color={focused ? colors.primary : colors.muted}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
