import { useCallback, useState } from "react";
import {
  Image,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Screen from "../../components/Screen";
import StudioAlert from "../../components/StudioAlert";
import { colors, fonts, card3D } from "../../lib/theme";

import {
  obterPastaDestino,
  escolherPastaDestino,
  restaurarPastaPadrao,
  type PastaDestino,
} from "../../modules/media-engine";

export default function SettingsScreen() {
  const [pasta, setPasta] = useState<PastaDestino | null>(null);
  const [carregando, setCarregando] = useState(false);

  const [alerta, setAlerta] = useState<{
    visivel: boolean;
    titulo: string;
    mensagem: string;
    tipo: "sucesso" | "erro" | "atencao" | "info";
  }>({
    visivel: false,
    titulo: "",
    mensagem: "",
    tipo: "info",
  });

  const carregarPasta = useCallback(async () => {
    try {
      const resultado = await obterPastaDestino();
      setPasta(resultado);
    } catch (erro) {
      setAlerta({
        visivel: true,
        titulo: "Atenção",
        mensagem: "Não foi possível consultar a pasta de destino.",
        tipo: "erro",
      });
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      carregarPasta();
    }, [carregarPasta])
  );

  async function escolherPasta() {
    if (carregando) return;

    setCarregando(true);

    try {
      const resultado = await escolherPastaDestino();

      if (resultado) {
        setPasta(resultado);

        setAlerta({
          visivel: true,
          titulo: "Pasta atualizada",
          mensagem:
            "Os próximos arquivos serão salvos na pasta escolhida.",
          tipo: "sucesso",
        });
      }
    } catch (erro) {
      setAlerta({
        visivel: true,
        titulo: "Erro",
        mensagem: "Não foi possível selecionar a pasta.",
        tipo: "erro",
      });
    } finally {
      setCarregando(false);
    }
  }

  async function restaurarPasta() {
    if (carregando) return;

    setCarregando(true);

    try {
      const resultado = await restaurarPastaPadrao();

      setPasta(resultado);

      setAlerta({
        visivel: true,
        titulo: "Pasta restaurada",
        mensagem:
          "Os próximos arquivos serão salvos nas pastas padrão do StudioMax.",
        tipo: "sucesso",
      });
    } catch (erro) {
      setAlerta({
        visivel: true,
        titulo: "Erro",
        mensagem: "Não foi possível restaurar a pasta padrão.",
        tipo: "erro",
      });
    } finally {
      setCarregando(false);
    }
  }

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

      <View style={[styles.card, { marginTop: -5 }]}>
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
          Local de salvamento
        </Text>

        <View style={styles.row}>
          <Ionicons
            name="folder-open-outline"
            size={36}
            color={colors.primary}
          />

          <View style={styles.info}>
            <Text style={styles.name}>
              Pasta de destino
            </Text>

            <Text style={styles.description}>
              {pasta?.nome || "Pastas padrão do StudioMax"}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            carregando && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          disabled={carregando}
          onPress={escolherPasta}
        >
          {carregando ? (
            <ActivityIndicator
              size="small"
              color="#FFFFFF"
            />
          ) : (
            <Ionicons
              name="folder-outline"
              size={20}
              color="#FFFFFF"
            />
          )}

          <Text style={styles.primaryButtonText}>
            Escolher pasta
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.secondaryButton,
            carregando && styles.disabledButton,
          ]}
          activeOpacity={0.8}
          disabled={carregando}
          onPress={restaurarPasta}
        >
          <Ionicons
            name="refresh-outline"
            size={20}
            color={colors.primary}
          />

          <Text style={styles.secondaryButtonText}>
            Restaurar pasta padrão
          </Text>
        </TouchableOpacity>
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

      <StudioAlert
        visivel={alerta.visivel}
        titulo={alerta.titulo}
        mensagem={alerta.mensagem}
        tipo={alerta.tipo}
        onFechar={() =>
          setAlerta((anterior) => ({
            ...anterior,
            visivel: false,
          }))
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
header: {
  alignItems: "center",
  paddingTop: 0,
  paddingBottom: 2,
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
  padding: 12,
  gap: 8,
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

  primaryButton: {
    ...card3D,
    backgroundColor: colors.primary,
    borderRadius: 14,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },

  primaryButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: "#FFFFFF",
  },

  secondaryButton: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 14,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },

  secondaryButtonText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.primary,
  },

  disabledButton: {
    opacity: 0.6,
  },
});