import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import * as Sharing from "expo-sharing";
import { useVideoPlayer, VideoView } from "expo-video";
import Screen from "../components/Screen";
import StudioAlert from "../components/StudioAlert";
import { card3D, colors, fonts } from "../lib/theme";

import { useEvent } from "expo";
import VideoTimeline from "../components/VideoTimeline";
import {
  cortarVideo,
  salvarMidia,
  selecionarArquivo,
} from "../modules/media-engine";

export default function CortarVideoScreen() {
  const router = useRouter();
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

  function mostrarAlerta(titulo: string, mensagem: string) {
    const tipo =
      titulo === "Sucesso"
        ? "sucesso"
        : titulo === "Erro"
          ? "erro"
          : titulo === "Atenção"
            ? "atencao"
            : "info";

    setAlerta({
      visivel: true,
      titulo,
      mensagem,
      tipo,
    });
  }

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
  const [salvando, setSalvando] = useState(false);
  const [videoExportado, setVideoExportado] = useState<string | null>(null);
  useEffect(() => {
    const subscription = player.addListener("sourceLoad", ({ duration }) => {
      setInicio(0);
      setFim(duration);
    });

    return () => subscription.remove();
  }, [player]);
  useEffect(() => {
    if (!uri || fim <= inicio) return;

    const subscription = player.addListener("timeUpdate", ({ currentTime }) => {
      if (currentTime >= fim) {
        player.pause();
        player.currentTime = inicio;
      } else if (currentTime < inicio) {
        player.currentTime = inicio;
      }
    });

    return () => subscription.remove();
  }, [player, uri, inicio, fim]);

  useEffect(() => {
    const subscription = player.addListener(
      "playingChange",
      ({ isPlaying }) => {
        if (
          isPlaying &&
          (player.currentTime < inicio || player.currentTime >= fim)
        ) {
          player.currentTime = inicio;
        }
      },
    );

    return () => subscription.remove();
  }, [player, inicio, fim]);
  async function selecionarVideo() {
    try {
      const arquivo = await selecionarArquivo("video/*");

      if (!arquivo) return;

      player.pause();

      setVideoExportado(null);
      setNome(arquivo.name);
      setUri(arquivo.uri);
    } catch (erro) {
      mostrarAlerta(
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
      mostrarAlerta("Atenção", "Selecione um intervalo válido.");
      return;
    }

    try {
      player.pause();
      setProcessando(true);
      setVideoExportado(null);

      const resultado = await cortarVideo(uri, inicio, fim);

      setVideoExportado(resultado);

      mostrarAlerta("Sucesso", "Vídeo cortado com sucesso!");
    } catch (erro) {
      mostrarAlerta(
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
    if (!videoExportado || salvando) return;

    try {
      setSalvando(true);

      const nomeBase = nome.replace(/\.[^.]+$/, "").trim() || "video";
      const resultado = await salvarMidia(
        videoExportado,
        `${nomeBase}_cortado.mp4`,
        "video/mp4",
      );

      mostrarAlerta(
        "Sucesso",
        `Vídeo salvo com sucesso!\n\n${resultado.caminho}`,
      );
    } catch (erro) {
      mostrarAlerta(
        "Erro",
        erro instanceof Error
          ? erro.message
          : "Não foi possível salvar o vídeo.",
      );
    } finally {
      setSalvando(false);
    }
  }

  async function compartilharVideo() {
    if (!videoExportado) return;

    try {
      if (!(await Sharing.isAvailableAsync())) {
        mostrarAlerta("Atenção", "Compartilhamento indisponível.");
        return;
      }

      await Sharing.shareAsync(videoExportado, {
        mimeType: "video/mp4",
        dialogTitle: "Compartilhar vídeo",
      });
    } catch {
      mostrarAlerta("Erro", "Não foi possível compartilhar o vídeo.");
    }
  }

  return (
    <Screen scroll={false} comBarra={false}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={26} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.title}>Cortar Vídeo</Text>
      </View>
      <ScrollView
        style={{
          flex: 1,
          minHeight: 0,
          marginTop: -8,
        }}
        contentContainerStyle={{
          flexGrow: 1,
          gap: 12,
          paddingTop: 0,
          paddingBottom: 0,
        }}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={[
            styles.selectCard,
            uri && {
              height: 75,
              padding: 8,
            },
          ]}
          activeOpacity={0.8}
          onPress={selecionarVideo}
        >
          <Ionicons name="videocam-outline" size={32} color={colors.primary} />

          <Text style={styles.selectTitle}>
            {uri ? "Trocar vídeo" : "Selecionar vídeo"}
          </Text>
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
            <VideoTimeline
              player={player}
              duracao={player.duration || 0}
              inicio={inicio}
              fim={fim}
              posicao={currentTime}
              onInicioChange={setInicio}
              onFimChange={setFim}
            />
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
                {processando
                  ? "Processando vídeo..."
                  : "Cortar e exportar vídeo"}
              </Text>
            </TouchableOpacity>
            {videoExportado && (
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={salvarVideo}
                  disabled={salvando}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="download-outline"
                    size={25}
                    color={colors.primary}
                  />
                  <Text style={styles.actionText}>
                    {salvando ? "Salvando..." : "Salvar vídeo"}
                  </Text>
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
      </ScrollView>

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
    height: 110,
    padding: 15,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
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
    flexGrow: 1,
    justifyContent: "space-between",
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
