import { ScrollView, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import Screen from "../../components/Screen";
import ToolGrid from "../../components/ToolGrid";
import { fonts } from "../../lib/theme";

export default function AudioScreen() {
  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Ionicons name="headset-outline" size={45} color="#FFFFFF" />

        <Text style={styles.title}>Editor de Áudio</Text>

        <Text style={styles.subtitle}>Transforme seus áudios</Text>
      </View>
      <ScrollView
        style={{ flex: 1, marginTop: -8 }}
        contentContainerStyle={{ paddingBottom: 0 }}
        showsVerticalScrollIndicator={false}
      >
        <ToolGrid
          items={[
            {
              title: "Cortar Áudio",
              icon: "cut-outline",
            },
            {
              title: "Juntar Áudios",
              icon: "link-outline",
            },
            {
              title: "Converter Áudio",
              icon: "sync-outline",
            },
            {
              title: "Comprimir Áudio",
              icon: "contract-outline",
            },
            {
              title: "Remover Ruídos",
              icon: "pulse-outline",
            },
            {
              title: "Ajustar Volume",
              icon: "volume-high-outline",
            },
            {
              title: "Alterar Velocidade",
              icon: "speedometer-outline",
            },
            {
              title: "Fade In / Out",
              icon: "trending-up-outline",
            },
            {
              title: "Criar Toques",
              icon: "notifications-outline",
            },
            {
              title: "Gravar Áudio",
              icon: "mic-outline",
            },
            {
              title: "Equalizador",
              icon: "options-outline",
            },
            {
              title: "Inverter Áudio",
              icon: "play-back-outline",
            },
          ]}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    paddingVertical: 12,
    gap: 4,
  },

  title: {
    fontFamily: fonts.bold,
    fontSize: 24,
    color: "#FFFFFF",
  },

  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: "#E0F2FE",
  },
});
