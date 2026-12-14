import { useEffect, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { useVideoPlayer, VideoView } from "expo-video";
import Screen from "../components/Screen";
import { colors, fonts, card3D } from "../lib/theme";
import * as MediaLibrary from "expo-media-library/legacy";
import * as Sharing from "expo-sharing";

import Slider from "@react-native-community/slider";
import { cortarVideo, selecionarArquivo } from "../modules/media-engine";
import { useEvent } from "expo";

export default function CortarVideoScreen() {
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [uri, setUri] = useState<string | null>(null);

  const player = useVideoPlayer(uri, (player) => {
    player.timeUpdateEventInterval = 0.1;
  });

  const { currentTime } = useEvent(player, "timeUpdate", {
    currentTime: 0,
    currentLiveTimestamp: null,
    currentOffsetFromLive: null,
    bufferedPosition: 0,
  });

  const [inicio, setInicio] = useState(0);
  const [fim, setFim] = useState(0);
  const [processando, setProcessando] = useState(false);
  const [videoExportado, setVideoExportado] = useState<string | null>(null);
  useEffect(() => {
    const subscription = player.addListener("sourceLoad", ({ duration }) => {
      setInicio(0);
      setFim(duration);
    });

    return () => subscription.remove();
  }, [player]);

  async function selecionarVideo() {
    try {
      const arquivo = await selecionarArquivo("video/*");

      if (!arquivo) return;

      player.pause();

      setVideoExportado(null);
      setNome(arquivo.name);
      setUri(arquivo.uri);
    } catch (erro) {
      Alert.alert(
        "Atenção",
        erro instanceof Error
          ? erro.message
          : "Não foi possível abrir o Archive.",
      );
    }
  }

  async function exportarVideo() {
    if (!uri || processando) return;

    if (fim <= inicio) {
      Alert.alert("Atenção", "Selecione um intervalo válido.");
      return;
    }

    try {
      player.pause();
      setProcessando(true);
      setVideoExportado(null);

      const resultado = await cortarVideo(uri, inicio, fim);

      setVideoExportado(resultado);

      Alert.alert("Sucesso", "Vídeo cortado com sucesso!");
    } catch (erro) {
      Alert.alert(
        "Erro",
        erro instanceof Error
          ? erro.message
          : "Não foi possível cortar o vídeo.",
      );
    } finally {
      setProcessando(false);
    }
  }

  async function salvarVideo() {
    if (!videoExportado) return;

    try {
      const permissao = await MediaLibrary.requestPermissionsAsync();

      if (!permissao.granted) {
        Alert.alert("Atenção", "Permita o acesso à galeria.");
        return;
      }

      await MediaLibrary.saveToLibraryAsync(videoExportado);

      Alert.alert("Sucesso", "Vídeo salvo na galeria!");
    } catch {
      Alert.alert("Erro", "Não foi possível salvar o vídeo.");
    }
  }

  async function compartilharVideo() {
    if (!videoExportado) return;

    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Atenção", "Compartilhamento indisponível.");
        return;
      }

      await Sharing.shareAsync(videoExportado, {
        mimeType: "video/mp4",
        dialogTitle: "Compartilhar vídeo",
      });
    } catch {
      Alert.alert("Erro", "Não foi possível compartilhar o vídeo.");
    }
  }

  return (
    <Screen>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={26} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.title}>Cortar Vídeo</Text>
      </View>

      <TouchableOpacity
        style={styles.selectCard}
        activeOpacity={0.8}
        onPress={selecionarVideo}
      >
        <Ionicons name="videocam-outline" size={42} color={colors.primary} />

        <Text style={styles.selectTitle}>
          {uri ? "Trocar vídeo" : "Selecionar vídeo"}
        </Text>

        <Text style={styles.description}>Escolha um vídeo do dispositivo</Text>
      </TouchableOpacity>

      {uri && (
        <View style={styles.editorCard}>
          <Text style={styles.fileName} numberOfLines={2}>
            {nome}
          </Text>

          <VideoView
            player={player}
            style={styles.video}
            nativeControls
            contentFit="contain"
          />
          <Text style={styles.fileName}>Início: {inicio.toFixed(1)} s</Text>

          <Slider
            minimumValue={0}
            maximumValue={fim}
            value={inicio}
            step={0.1}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor="#94A3B8"
            thumbTintColor={colors.primary}
            onValueChange={(valor) => {
              setInicio(valor);
              player.currentTime = valor;
            }}
          />

          <Text style={styles.fileName}>Fim: {fim.toFixed(1)} s</Text>

          <Slider
            minimumValue={inicio}
            maximumValue={player.duration || 0}
            value={fim}
            step={0.1}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor="#94A3B8"
            thumbTintColor={colors.primary}
            onValueChange={(valor) => {
              setFim(valor);
              player.currentTime = valor;
            }}
          />

          <Text style={styles.fileName}>
            Posição atual: {currentTime.toFixed(1)} s
          </Text>

          <Text style={styles.selectTitle}>
            Duração selecionada: {(fim - inicio).toFixed(1)} s
          </Text>
          <TouchableOpacity
            style={[styles.exportButton, processando && { opacity: 0.6 }]}
            activeOpacity={0.8}
            disabled={processando}
            onPress={exportarVideo}
          >
            {processando ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="cut-outline" size={24} color="#FFFFFF" />
            )}

            <Text style={styles.exportText}>
              {processando ? "Processando vídeo..." : "Cortar e exportar vídeo"}
            </Text>
          </TouchableOpacity>
          {videoExportado && (
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={salvarVideo}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="download-outline"
                  size={25}
                  color={colors.primary}
                />
                <Text style={styles.actionText}>Salvar vídeo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={compartilharVideo}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="share-social-outline"
                  size={25}
                  color={colors.primary}
                />
                <Text style={styles.actionText}>Compartilhar</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 65,
    gap: 12,
  },

  back: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    fontFamily: fonts.bold,
    fontSize: 23,
    color: "#FFFFFF",
  },

  selectCard: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 22,
    alignItems: "center",
    gap: 8,
  },

  selectTitle: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: colors.text,
  },

  description: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    textAlign: "center",
  },

  editorCard: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 12,
    gap: 12,
  },

  fileName: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
    textAlign: "center",
  },

  video: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000000",
    borderRadius: 16,
  },

  exportButton: {
    ...card3D,
    backgroundColor: colors.primary,
    borderRadius: 18,
    minHeight: 55,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 8,
  },

  exportText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: "#FFFFFF",
  },

  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },

  actionButton: {
    ...card3D,
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    minHeight: 75,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  actionText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text,
  },
});
