import {
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import Screen from "../../components/Screen";
import { colors, fonts, card3D } from "../../lib/theme";

export default function SettingsScreen() {
  return (
    <Screen>
      <View style={styles.header}>
        <Ionicons
          name="settings-outline"
          size={45}
          color="#FFFFFF"
        />

        <Text style={styles.title}>
          Ajustes
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Aplicativo
        </Text>

        <View style={styles.row}>
          <Image
            source={require("../../assets/images/studiomax-logo.png")}
            style={styles.appIcon}
          />

          <View style={styles.info}>
            <Text style={styles.name}>
              StudioMax
            </Text>

            <Text style={styles.description}>
              Versão 1.0.0
            </Text>

            <Text style={styles.description}>
              Editor de vídeo e áudio
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Processamento
        </Text>

        <View style={styles.row}>
          <Ionicons
            name="hardware-chip-outline"
            size={34}
            color={colors.primary}
          />

          <View style={styles.info}>
            <Text style={styles.name}>
              Processamento local
            </Text>

            <Text style={styles.description}>
              Motor multimídia em desenvolvimento.
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Desenvolvido por
        </Text>

        <View style={styles.row}>
          <Image
            source={require("../../assets/images/foto-jose.png")}
            style={styles.photo}
          />

          <View style={[styles.info, { marginLeft: 22 }]}>
            <Text style={styles.name}>
              José Correia Carvalho
            </Text>

            <Image
              source={require("../../assets/images/rubrica-dark.png")}
              style={styles.signature}
              resizeMode="contain"
            />
          </View>
        </View>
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

  card: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 15,
    gap: 12,
  },

  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.primary,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  info: {
    flex: 1,
  },

  appIcon: {
    width: 65,
    height: 65,
    borderRadius: 16,
  },

  photo: {
    width: 65,
    height: 65,
    borderRadius: 33,
  },

  signature: {
    width: 145,
    height: 45,
    marginTop: 4,
    tintColor: "#000000",
  },

  name: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.text,
  },

  description: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
  },
});