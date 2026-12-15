import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Screen from "../../components/Screen";
import ToolGrid from "../../components/ToolGrid";
import { fonts } from "../../lib/theme";

export default function VideoScreen() {
  const router = useRouter();

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Ionicons name="film-outline" size={45} color="#FFFFFF" />

        <Text style={styles.title}>Editor de Vídeo</Text>

        <Text style={styles.subtitle}>Transforme seus vídeos</Text>
      </View>

      <ScrollView
        style={{ flex: 1, marginTop: -8 }}
        contentContainerStyle={{ paddingBottom: 0 }}
        showsVerticalScrollIndicator={false}
      >
        <ToolGrid
          items={[
            {
              title: "Cortar Vídeo",
              icon: "cut-outline",
              onPress: () => router.push("/cortar-video"),
            },
            {
              title: "Juntar Vídeos",
              icon: "link-outline",
              onPress: () => router.push("/juntar-videos"),
            },
            {
              title: "Extrair Áudio",
              icon: "musical-note-outline",
            },
            {
              title: "Comprimir Vídeo",
              icon: "contract-outline",
            },
            {
              title: "Converter Vídeo",
              icon: "sync-outline",
            },
            {
              title: "Remover Áudio",
              icon: "volume-mute-outline",
            },
            {
              title: "Adicionar Música",
              icon: "musical-notes-outline",
            },
            {
              title: "Alterar Velocidade",
              icon: "speedometer-outline",
            },
            {
              title: "Girar Vídeo",
              icon: "refresh-outline",
            },
            {
              title: "Extrair Imagem",
              icon: "image-outline",
            },
            {
              title: "Espelhar Vídeo",
              icon: "swap-horizontal-outline",
            },
            {
              title: "Redimensionar",
              icon: "resize-outline",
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
