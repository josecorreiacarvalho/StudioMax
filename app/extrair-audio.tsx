import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useEvent } from "expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useVideoPlayer, VideoView } from "expo-video";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import * as Sharing from "expo-sharing";

import Screen from "../components/Screen";
import StudioAlert from "../components/StudioAlert";
import VideoTimeline from "../components/VideoTimeline";

import { colors, fonts, card3D } from "../lib/theme";

import {
  selecionarArquivo,
  extrairAudio,
  salvarMidia,
  type FormatoAudio,
} from "../modules/media-engine";

const formatos: FormatoAudio[] = [
  "mp3",
  "m4a",
  "wav",
  "aac",
  "flac",
];

const qualidades = [64, 128, 192, 256, 320];

function formatarTempo(segundos: number) {
  const total = Math.max(0, Math.floor(segundos || 0));

  return (
    `${String(Math.floor(total / 60)).padStart(2, "0")}:` +
    `${String(total % 60).padStart(2, "0")}`
  );
}

export default function ExtrairAudioScreen() {
  const router = useRouter();

  const [uri, setUri] = useState<string | null>(null);
  const [nomeVideo, setNomeVideo] = useState("");
  const [nomeAudio, setNomeAudio] = useState("");

  const [formato, setFormato] =
    useState<FormatoAudio>("mp3");

  const [qualidade, setQualidade] = useState(128);

  const [modo, setModo] =
    useState<"completo" | "trecho">("completo");

  const [duracao, setDuracao] = useState(0);
  const [inicio, setInicio] = useState(0);
  const [fim, setFim] = useState(0);

  const [processando, setProcessando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const [audioExportado, setAudioExportado] =
    useState<string | null>(null);

  const player = useVideoPlayer(uri, (player) => {
    player.timeUpdateEventInterval = 0.1;
  });

  const audioPlayer = useAudioPlayer(audioExportado);
  const audioStatus = useAudioPlayerStatus(audioPlayer);

  const { currentTime } = useEvent(
    player,
    "timeUpdate",
    {
      currentTime: 0,
      currentLiveTimestamp: null,
      currentOffsetFromLive: null,
      bufferedPosition: 0,
    },
  );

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

  function mostrarAlerta(
    titulo: string,
    mensagem: string,
  ) {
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

  useEffect(() => {
    const subscription = player.addListener(
      "sourceLoad",
      ({ duration }) => {
        setDuracao(duration);
        setInicio(0);
        setFim(duration);
      },
    );

    return () => subscription.remove();
  }, [player]);

  useEffect(() => {
    if (modo !== "trecho" || fim <= inicio) return;

    const subscription = player.addListener(
      "timeUpdate",
      ({ currentTime }) => {
        if (currentTime >= fim) {
          player.pause();
          player.currentTime = inicio;
        } else if (currentTime < inicio) {
          player.currentTime = inicio;
        }
      },
    );

    return () => subscription.remove();
  }, [player, modo, inicio, fim]);

  function limparResultado() {
    audioPlayer.pause();
    setAudioExportado(null);
  }

  async function selecionarVideo() {
    try {
      const arquivo = await selecionarArquivo("video/*");

      if (!arquivo) return;

      player.pause();
      limparResultado();

      setDuracao(0);
      setInicio(0);
      setFim(0);
      setModo("completo");

      setUri(arquivo.uri);
      setNomeVideo(arquivo.name);

      setNomeAudio(
        arquivo.name.replace(/\.[^.]+$/, ""),
      );
    } catch (erro) {
      mostrarAlerta(
        "Erro",
        erro instanceof Error
          ? erro.message
          : "Não foi possível selecionar o vídeo.",
      );
    }
  }

  function alterarModo(
    novoModo: "completo" | "trecho",
  ) {
    player.pause();
    limparResultado();

    setModo(novoModo);

    if (novoModo === "completo") {
      setInicio(0);
      setFim(duracao);
      player.currentTime = 0;
    }
  }

  async function exportarAudio() {
    if (!uri || processando || salvando) return;

    if (!nomeAudio.trim()) {
      mostrarAlerta(
        "Atenção",
        "Informe o nome do arquivo.",
      );
      return;
    }

    const tempoInicio =
      modo === "completo" ? 0 : inicio;

    const tempoFim =
      modo === "completo" ? duracao : fim;

    if (tempoFim <= tempoInicio) {
      mostrarAlerta(
        "Atenção",
        "Selecione um intervalo válido.",
      );
      return;
    }

    try {
      player.pause();
      limparResultado();
      setProcessando(true);

      const resultado = await extrairAudio(
        uri,
        tempoInicio,
        tempoFim,
        formato,
        qualidade,
        nomeAudio.trim(),
      );

      setAudioExportado(resultado);

      mostrarAlerta(
        "Sucesso",
        "Áudio extraído com sucesso!",
      );
    } catch (erro) {
      mostrarAlerta(
        "Erro",
        erro instanceof Error
          ? erro.message
          : "Não foi possível extrair o áudio.",
      );
    } finally {
      setProcessando(false);
    }
  }

  async function reproduzirAudio() {
    if (!audioExportado) return;

    try {
      player.pause();

      if (audioStatus.playing) {
        audioPlayer.pause();
      } else {
        if (
          audioStatus.duration > 0 &&
          audioStatus.currentTime >=
            audioStatus.duration - 0.1
        ) {
          await audioPlayer.seekTo(0);
        }

        audioPlayer.play();
      }
    } catch {
      mostrarAlerta(
        "Erro",
        "Não foi possível reproduzir o áudio.",
      );
    }
  }

  async function salvarAudio() {
    if (!audioExportado || salvando) return;

    const tipos: Record<FormatoAudio, string> = {
      mp3: "audio/mpeg",
      m4a: "audio/mp4",
      wav: "audio/wav",
      aac: "audio/aac",
      flac: "audio/flac",
    };

    try {
      setSalvando(true);

      const resultado = await salvarMidia(
        audioExportado,
        `${nomeAudio.trim()}.${formato}`,
        tipos[formato],
      );

      mostrarAlerta(
        "Sucesso",
        `Áudio salvo com sucesso!\n\n${resultado.caminho}`,
      );
    } catch (erro) {
      mostrarAlerta(
        "Erro",
        erro instanceof Error
          ? erro.message
          : "Não foi possível salvar o áudio.",
      );
    } finally {
      setSalvando(false);
    }
  }

  async function compartilharAudio() {
    if (!audioExportado) return;

    const tipos = {
      mp3: "audio/mpeg",
      m4a: "audio/mp4",
      wav: "audio/wav",
      aac: "audio/aac",
      flac: "audio/flac",
    };

    try {
      if (!(await Sharing.isAvailableAsync())) {
        mostrarAlerta(
          "Atenção",
          "Compartilhamento indisponível.",
        );
        return;
      }

      await Sharing.shareAsync(audioExportado, {
        mimeType: tipos[formato],
        dialogTitle: "Compartilhar áudio",
      });
    } catch {
      mostrarAlerta(
        "Erro",
        "Não foi possível compartilhar o áudio.",
      );
    }
  }

  const semPerdas =
    formato === "wav" || formato === "flac";

  return (
    <Screen scroll={false} comBarra={false}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.back}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={26}
            color="#FFFFFF"
          />
        </TouchableOpacity>

        <Text style={styles.title}>
          Extrair Áudio
        </Text>
      </View>

      <ScrollView
        style={{
          flex: 1,
          marginTop: 0,
          marginBottom: 0,
        }}
        contentContainerStyle={{
          gap: 6,
          paddingBottom: 4,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          style={styles.selectCard}
          activeOpacity={0.8}
          disabled={processando || salvando}
          onPress={selecionarVideo}
        >
          <Ionicons
            name="musical-notes-outline"
            size={32}
            color={colors.primary}
          />

          <Text style={styles.selectTitle}>
            {uri ? "Trocar vídeo" : "Selecionar vídeo"}
          </Text>
        </TouchableOpacity>

        {uri && (
          <>
            <View style={styles.card}>
              <Text
                style={styles.fileName}
                numberOfLines={2}
              >
                {nomeVideo}
              </Text>

              <VideoView
                player={player}
                style={styles.video}
                nativeControls
                contentFit="contain"
              />

              <Text style={styles.description}>
                Duração: {formatarTempo(duracao)}
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Intervalo de extração
              </Text>

              <View style={styles.row}>
                <TouchableOpacity
                  disabled={processando || salvando}
                  style={[
                    styles.option,
                    modo === "completo" &&
                      styles.optionActive,
                  ]}
                  onPress={() =>
                    alterarModo("completo")
                  }
                >
                  <Text
                    style={[
                      styles.optionText,
                      modo === "completo" &&
                        styles.optionTextActive,
                    ]}
                  >
                    Áudio completo
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={processando || salvando}
                  style={[
                    styles.option,
                    modo === "trecho" &&
                      styles.optionActive,
                  ]}
                  onPress={() =>
                    alterarModo("trecho")
                  }
                >
                  <Text
                    style={[
                      styles.optionText,
                      modo === "trecho" &&
                        styles.optionTextActive,
                    ]}
                  >
                    Selecionar trecho
                  </Text>
                </TouchableOpacity>
              </View>

              {modo === "trecho" && (
                <VideoTimeline
                  player={player}
                  duracao={duracao}
                  inicio={inicio}
                  fim={fim}
                  posicao={currentTime}
                  onInicioChange={(valor) => {
                    if (processando || salvando) return;
                    limparResultado();
                    setInicio(valor);
                  }}
                  onFimChange={(valor) => {
                    if (processando || salvando) return;
                    limparResultado();
                    setFim(valor);
                  }}
                />
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                Formato do áudio
              </Text>

              <View style={styles.options}>
                {formatos.map((item) => (
                  <TouchableOpacity
                    key={item}
                    disabled={processando || salvando}
                    style={[
                      styles.formatOption,
                      formato === item &&
                        styles.optionActive,
                    ]}
                    onPress={() => {
                      limparResultado();
                      setFormato(item);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        formato === item &&
                          styles.optionTextActive,
                      ]}
                    >
                      {item.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.sectionTitle}>
                Qualidade
              </Text>

              {semPerdas ? (
                <View style={styles.lossless}>
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color="#16A34A"
                  />

                  <Text style={styles.losslessText}>
                    Codificação sem perdas
                  </Text>
                </View>
              ) : (
                <View style={styles.options}>
                  {qualidades.map((item) => (
                    <TouchableOpacity
                      key={item}
                      disabled={processando || salvando}
                      style={[
                        styles.qualityOption,
                        qualidade === item &&
                          styles.optionActive,
                      ]}
                      onPress={() => {
                        limparResultado();
                        setQualidade(item);
                      }}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          qualidade === item &&
                            styles.optionTextActive,
                        ]}
                      >
                        {item}
                      </Text>

                      <Text
                        style={[
                          styles.kbps,
                          qualidade === item &&
                            styles.optionTextActive,
                        ]}
                      >
                        kbps
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              <Text style={styles.sectionTitle}>
                Nome do arquivo
              </Text>

              <View style={styles.inputCard}>
                <TextInput
                  value={nomeAudio}
                  editable={!processando && !salvando}
                  onChangeText={(texto) => {
                    limparResultado();
                    setNomeAudio(texto);
                  }}
                  placeholder="Nome do áudio"
                  placeholderTextColor="#64748B"
                  style={styles.input}
                  selectTextOnFocus
                />

                <Text style={styles.extension}>
                  .{formato}
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.exportButton,
                  (processando || duracao <= 0) && {
                    opacity: 0.6,
                  },
                ]}
                disabled={processando || salvando || duracao <= 0}
                activeOpacity={0.8}
                onPress={exportarAudio}
              >
                {processando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons
                    name="musical-note-outline"
                    size={25}
                    color="#FFFFFF"
                  />
                )}

                <Text style={styles.exportText}>
                  {processando
                    ? "Extraindo áudio..."
                    : "Extrair e exportar áudio"}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {audioExportado && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>
              Áudio extraído
            </Text>

            <Ionicons
              name="musical-notes"
              size={55}
              color={colors.primary}
              style={{ alignSelf: "center" }}
            />

            <Text style={styles.fileName}>
              {nomeAudio}.{formato}
            </Text>

            <View style={styles.audioProgress}>
              <View
                style={[
                  styles.audioProgressFill,
                  {
                    width: `${
                      audioStatus.duration > 0
                        ? Math.min(
                            100,
                            (audioStatus.currentTime /
                              audioStatus.duration) *
                              100,
                          )
                        : 0
                    }%`,
                  },
                ]}
              />
            </View>

            <View style={styles.timeRow}>
              <Text style={styles.description}>
                {formatarTempo(
                  audioStatus.currentTime,
                )}
              </Text>

              <Text style={styles.description}>
                {formatarTempo(audioStatus.duration)}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.playButton}
              activeOpacity={0.8}
              onPress={reproduzirAudio}
            >
              <Ionicons
                name={
                  audioStatus.playing
                    ? "pause"
                    : "play"
                }
                size={30}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <View style={styles.row}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={salvarAudio}
                disabled={salvando}
              >
                <Ionicons
                  name="download-outline"
                  size={26}
                  color={colors.primary}
                />

                <Text style={styles.actionText}>
                  {salvando ? "Salvando..." : "Salvar áudio"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={compartilharAudio}
              >
                <Ionicons
                  name="share-social-outline"
                  size={26}
                  color={colors.primary}
                />

                <Text style={styles.actionText}>
                  Compartilhar
                </Text>
              </TouchableOpacity>
            </View>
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
    minHeight: 45,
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

  card: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 8,
    gap: 5,
  },

  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.text,
  },

  fileName: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
    textAlign: "center",
  },

  video: {
    width: "100%",
    aspectRatio: 2.4,
    backgroundColor: "#000000",
    borderRadius: 16,
  },

  row: {
    flexDirection: "row",
    gap: 8,
  },

  options: {
    flexDirection: "row",
    gap: 6,
  },

  option: {
    ...card3D,
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },

  formatOption: {
    ...card3D,
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },

  qualityOption: {
    ...card3D,
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },

  optionActive: {
    backgroundColor: colors.primary,
    borderColor: "#0756C9",
    borderBottomColor: "#063A87",
  },

  optionText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.text,
  },

  optionTextActive: {
    color: "#FFFFFF",
  },

  kbps: {
    fontFamily: fonts.regular,
    fontSize: 10,
    color: colors.muted,
  },

  lossless: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(220,252,231,0.85)",
  },

  losslessText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: "#15803D",
  },

  inputCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "rgba(255,255,255,0.85)",
    paddingHorizontal: 12,
    minHeight: 40,
  },

  input: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
  },

  extension: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.primary,
  },

  exportButton: {
    ...card3D,
    backgroundColor: colors.primary,
    borderRadius: 18,
    minHeight: 45,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 0,
  },

  exportText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: "#FFFFFF",
  },

  audioProgress: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#CBD5E1",
    overflow: "hidden",
  },

  audioProgressFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: colors.primary,
  },

  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  playButton: {
    ...card3D,
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: colors.primary,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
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