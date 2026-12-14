import { StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import Screen from "../../components/Screen";
import { colors, fonts, card3D } from "../../lib/theme";

export default function ArquivosScreen() {
  return (
    <Screen>
      <View style={styles.header}>
        <Ionicons
          name="folder-open-outline"
          size={45}
          color="#FFFFFF"
        />

        <Text style={styles.title}>
          Meus Arquivos
        </Text>

        <Text style={styles.subtitle}>
          Seus vídeos e áudios editados
        </Text>
      </View>

      <View style={styles.card}>
        <Ionicons
          name="folder-open-outline"
          size={60}
          color={colors.primary}
        />

        <Text style={styles.cardTitle}>
          Nenhum arquivo
        </Text>

        <Text style={styles.description}>
          Os arquivos produzidos pelo StudioMax
          aparecerão aqui quando a exportação
          estiver disponível.
        </Text>
      </View>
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

  card: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 24,
    alignItems: "center",
    padding: 25,
    gap: 10,
  },

  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: colors.text,
  },

  description: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
  },
});