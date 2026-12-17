import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import Screen from "../components/Screen";
import StudioAlert from "../components/StudioAlert";
import VideoPreviewItem from "../components/VideoPreviewItem";
import { card3D, colors, fonts } from "../lib/theme";

import {
  juntarVideos,
  salvarMidia,
  selecionarArquivos,
  type ArquivoSelecionado,
} from "../modules/media-engine";

export default function JuntarVideosScreen() {
  const router = useRouter();
  const listaRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [videos, setVideos] = useState<ArquivoSelecionado[]>([]);
  const [processando, setProcessando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [videoExportado, setVideoExportado] = useState<string | null>(null);

  const player = useVideoPlayer(videoExportado);
  const [previaAtiva, setPreviaAtiva] = useState(false);
  const [indicePrevia, setIndicePrevia] = useState(0);

  const playerPrevia = useVideoPlayer(null);

  useEffect(() => {
    if (!previaAtiva) return;

    const subscription = playerPrevia.addListener("playToEnd", () => {
      if (indicePrevia < videos.length - 1) {
        setIndicePrevia((anterior) => anterior + 1);
      } else {
        setPreviaAtiva(false);
        setIndicePrevia(0);
      }
    });

    return () => subscription.remove();
  }, [playerPrevia, previaAtiva, indicePrevia, videos.length]);

  useEffect(() => {
    if (!previaAtiva) return;

    const video = videos[indicePrevia];

    if (!video) return;

    let ativo = true;

    async function reproduzir() {
      try {
        await playerPrevia.replaceAsync(video.uri);

        if (ativo) {
          playerPrevia.play();
        }
      } catch {
        if (ativo) {
          setPreviaAtiva(false);
          mostrarAlerta("Erro", "Não foi possível reproduzir a prévia.");
        }
      }
    }

    void reproduzir();

    return () => {
      ativo = false;
      playerPrevia.pause();
    };
  }, [playerPrevia, previaAtiva, indicePrevia, videos]);

  useEffect(() => {
    if (previaAtiva || videoExportado) {
      listaRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [previaAtiva, videoExportado]);

  function pararPrevia() {
    playerPrevia.pause();
    setPreviaAtiva(false);
    setIndicePrevia(0);
  }

  function iniciarPrevia() {
    if (!videos.length) return;

    player.pause();
    setIndicePrevia(0);
    setPreviaAtiva(true);
  }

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

  async function adicionarVideos() {
    try {
      const arquivos = await selecionarArquivos("video/*");

      if (!arquivos.length) return;

      pararPrevia();
      player.pause();
      setVideoExportado(null);

      setVideos((anteriores) => [
        ...anteriores,
        ...arquivos.filter(
          (arquivo) => !anteriores.some((video) => video.uri === arquivo.uri),
        ),
      ]);
    } catch (erro) {
      mostrarAlerta(
        "Erro",
        erro instanceof Error
          ? erro.message
          : "Não foi possível selecionar os vídeos.",
      );
    }
  }

  function removerVideo(index: number) {
    pararPrevia();
    player.pause();
    setVideoExportado(null);

    setVideos((anteriores) => anteriores.filter((_, i) => i !== index));
  }

  function moverVideo(index: number, direcao: number) {
    const destino = index + direcao;

    if (destino < 0 || destino >= videos.length) return;

    pararPrevia();
    player.pause();
    setVideoExportado(null);

    setVideos((anteriores) => {
      const lista = [...anteriores];

      [lista[index], lista[destino]] = [lista[destino], lista[index]];

      return lista;
    });
  }

  async function exportarVideos() {
    if (processando) return;

    if (videos.length < 2) {
      mostrarAlerta("Atenção", "Selecione pelo menos dois vídeos.");
      return;
    }

    try {
      pararPrevia();
      player.pause();
      setProcessando(true);
      setVideoExportado(null);

      const resultado = await juntarVideos(videos.map((video) => video.uri));

      setVideoExportado(resultado);

      mostrarAlerta("Sucesso", "Vídeos unidos com sucesso!");
    } catch (erro) {
      mostrarAlerta(
        "Erro",
        erro instanceof Error
          ? erro.message
          : "Não foi possível juntar os vídeos.",
      );
    } finally {
      setProcessando(false);
    }
  }

  async function salvarVideo() {
    if (!videoExportado || salvando) return;

    try {
      setSalvando(true);

      const nome = `videos_unidos_${Date.now()}.mp4`;
      const resultado = await salvarMidia(
        videoExportado,
        nome,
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

        <Text style={styles.title}>Juntar Vídeos</Text>
      </View>

      <View style={styles.layout}>
        <TouchableOpacity
          style={[
            styles.selectCard,
            videos.length > 0 && {
              height: 75,
              padding: 8,
            },
          ]}
          activeOpacity={0.8}
          onPress={adicionarVideos}
          disabled={processando}
        >
          <Ionicons
            name="add-circle-outline"
            size={32}
            color={colors.primary}
          />

          <Text style={styles.selectTitle}>Adicionar vídeos</Text>
        </TouchableOpacity>

        {videos.length > 0 && (
          <>
            <View style={[styles.editorCard, styles.listaCard]}>
              <Text style={styles.sectionTitle}>
                Vídeos selecionados ({videos.length})
              </Text>

              <Text style={styles.description}>
                Organize os vídeos na ordem desejada
              </Text>

              <ScrollView
                ref={listaRef}
                style={styles.listaScroll}
                contentContainerStyle={styles.listaConteudo}
                showsVerticalScrollIndicator
              >
                {previaAtiva && (
                  <View style={styles.previaCard}>
                    <Text style={styles.sectionTitle}>Prévia da sequência</Text>

                    <VideoView
                      player={playerPrevia}
                      style={styles.video}
                      nativeControls
                      contentFit="contain"
                    />

                    <Text style={styles.description}>
                      Vídeo {indicePrevia + 1} de {videos.length}
                    </Text>

                    <Text style={styles.fileName} numberOfLines={2}>
                      {videos[indicePrevia]?.name}
                    </Text>
                  </View>
                )}

                {videoExportado && (
                  <View style={styles.editorCard}>
                    <Text style={styles.sectionTitle}>Vídeo finalizado</Text>

                    <VideoView
                      player={player}
                      style={styles.video}
                      nativeControls
                      contentFit="contain"
                    />

                    <View style={styles.actions}>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={salvarVideo}
                        disabled={salvando}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name="download-outline"
                          size={26}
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
                          size={26}
                          color={colors.primary}
                        />

                        <Text style={styles.actionText}>Compartilhar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
                {videos.map((video, index) => (
                  <View key={video.uri} style={styles.videoCard}>
                    <View style={styles.numero}>
                      <Text style={styles.numeroTexto}>{index + 1}</Text>
                    </View>

                    <VideoPreviewItem uri={video.uri} />

                    <View style={styles.videoInfo}>
                      <Text style={styles.fileName} numberOfLines={2}>
                        {video.name}
                      </Text>
                    </View>

                    <View style={styles.controls}>
                      <TouchableOpacity
                        disabled={index === 0 || processando}
                        onPress={() => moverVideo(index, -1)}
                        style={{
                          opacity: index === 0 ? 0.3 : 1,
                        }}
                      >
                        <Ionicons
                          name="chevron-up-circle"
                          size={26}
                          color={colors.primary}
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        disabled={index === videos.length - 1 || processando}
                        onPress={() => moverVideo(index, 1)}
                        style={{
                          opacity: index === videos.length - 1 ? 0.3 : 1,
                        }}
                      >
                        <Ionicons
                          name="chevron-down-circle"
                          size={26}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                      disabled={processando}
                      onPress={() => removerVideo(index)}
                      style={styles.removeButton}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={24}
                        color="#DC2626"
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
            <View style={styles.rodape}>
              <TouchableOpacity
                style={styles.previaButton}
                activeOpacity={0.8}
                disabled={processando}
                onPress={previaAtiva ? pararPrevia : iniciarPrevia}
              >
                <Ionicons
                  name={
                    previaAtiva ? "stop-circle-outline" : "play-circle-outline"
                  }
                  size={27}
                  color={colors.primary}
                />

                <Text style={styles.previaTexto}>
                  {previaAtiva ? "Encerrar prévia" : "Visualizar sequência"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.exportButton,
                  (processando || videos.length < 2) && {
                    opacity: 0.6,
                  },
                ]}
                disabled={processando || videos.length < 2}
                activeOpacity={0.8}
                onPress={exportarVideos}
              >
                {processando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="link-outline" size={25} color="#FFFFFF" />
                )}

                <Text style={styles.exportText}>
                  {processando
                    ? "Juntando vídeos..."
                    : "Juntar e exportar vídeos"}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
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

  layout: {
    flex: 1,
    minHeight: 0,
    marginBottom: 0,
    gap: 8,
    paddingBottom: 0,
  },
  listaCard: {
    flex: 1,
    minHeight: 0,
  },
  listaScroll: {
    flex: 1,
  },
  listaConteudo: {
    gap: 10,
    paddingBottom: 8,
  },
  rodape: {
    gap: 8,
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
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 12,
    gap: 12,
  },

  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: colors.text,
    textAlign: "center",
  },

  videoCard: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 6,
    minHeight: 75,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  numero: {
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  numeroTexto: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: "#FFFFFF",
  },

  videoInfo: {
    flex: 1,
  },

  fileName: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text,
  },

  controls: {
    gap: 4,
    alignItems: "center",
  },

  removeButton: {
    padding: 5,
  },

  exportButton: {
    ...card3D,
    backgroundColor: colors.primary,
    borderRadius: 18,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    width: "100%",
  },

  exportText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: "#FFFFFF",
  },

  video: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000000",
    borderRadius: 16,
  },

  actions: {
    flexDirection: "row",
    gap: 10,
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

  previaCard: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 12,
    gap: 10,
  },

  previaButton: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 18,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    width: "100%",
  },

  previaTexto: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.primary,
  },
});
