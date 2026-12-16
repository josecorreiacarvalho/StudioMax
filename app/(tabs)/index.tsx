import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Screen from "../../components/Screen";
import ToolGrid from "../../components/ToolGrid";
import { colors, fonts } from "../../lib/theme";

export default function HomeScreen() {
  const router = useRouter();

  const abrirVideo = () => router.push("/video");
  const abrirAudio = () => router.push("/audio");

  return (
    <Screen>
      <View style={styles.header}>
        <Image
          source={require("../../assets/images/studiomax-logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.headerText}>
          <Text style={styles.title}>
            Studio
            <Text style={styles.highlight}>Max</Text>
          </Text>

          <Text style={styles.subtitle}>
            Edição de vídeo e áudio{"\n"}
            em um só lugar
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.mainCard}
        activeOpacity={0.8}
        onPress={abrirVideo}
      >
        <View style={styles.mainIcon}>
          <Ionicons name="film" size={49} color={colors.primary} />
        </View>

        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Editor de Vídeo</Text>

          <Text style={styles.cardDescription}>
            Corte, junte, converta e edite seus vídeos.
          </Text>
        </View>

        <Ionicons
          name="chevron-forward-circle"
          size={28}
          color={colors.primary}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.mainCard}
        activeOpacity={0.8}
        onPress={abrirAudio}
      >
        <View style={styles.mainIcon}>
          <Ionicons name="headset" size={49} color={colors.primary} />
        </View>

        <View style={styles.cardText}>
          <Text style={styles.cardTitle}>Editor de Áudio</Text>

          <Text style={styles.cardDescription}>
            Corte, junte, converta e edite seus áudios.
          </Text>
        </View>

        <Ionicons
          name="chevron-forward-circle"
          size={28}
          color={colors.primary}
        />
      </TouchableOpacity>

      <View style={styles.sectionHeader}>
        <Ionicons name="flash" size={23} color="#FFFFFF" />

        <Text style={styles.sectionTitle}>Ferramentas Rápidas</Text>
      </View>

      <ToolGrid
        columns={4}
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
            onPress: () => router.push("/extrair-audio"),
          },
          {
            title: "Comprimir Vídeo",
            icon: "contract-outline",
            onPress: () => router.push("/comprimir-video"),
          },
          {
            title: "Cortar Áudio",
            icon: "pulse-outline",
            onPress: abrirAudio,
          },
          {
            title: "Juntar Áudios",
            icon: "musical-notes-outline",
            onPress: abrirAudio,
          },
          {
            title: "Converter Formato",
            icon: "sync-outline",
            onPress: abrirAudio,
          },
          {
            title: "Mais Ferramentas",
            icon: "apps-outline",
            onPress: abrirVideo,
          },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 125,
    gap: 12,
  },

  logo: {
    width: 100,
    height: 100,
  },

  headerText: {
    flex: 1,
  },

  title: {
    fontFamily: fonts.bold,
    fontSize: 29,
    color: "#FFFFFF",
  },

  highlight: {
    color: "#BAE6FD",
  },

  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: "#FFFFFF",
    lineHeight: 19,
  },

  mainCard: {
    minHeight: 108,
    backgroundColor: colors.card,
    borderRadius: 24,

    borderWidth: 1,
    borderTopWidth: 2,
    borderBottomWidth: 5,

    borderTopColor: "#FFFFFF",
    borderLeftColor: "#E2E8F0",
    borderRightColor: "#94A3B8",
    borderBottomColor: "#64748B",

    elevation: 8,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.35,
    shadowRadius: 6,

    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 10,
  },

  mainIcon: {
    width: 64,
    alignItems: "center",
    justifyContent: "center",
  },

  cardText: {
    flex: 1,
  },

  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.text,
  },

  cardDescription: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    marginTop: 3,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },

  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: "#FFFFFF",
  },
});
