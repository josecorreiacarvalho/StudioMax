import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Switch,
} from "react-native";
import { useRouter } from "expo-router";
import { useEvent } from "expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useVideoPlayer, VideoView } from "expo-video";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import * as Sharing from "expo-sharing";
import Screen from "../components/Screen";
import StudioAlert from "../components/StudioAlert";
import { colors, fonts, card3D } from "../lib/theme";
import { salvarMidia, selecionarArquivo, adicionarMusica } from "../modules/media-engine";

type Alerta = {
  titulo: string;
  mensagem: string;
  tipo: "sucesso" | "erro" | "atencao" | "info";
};

export default function AdicionarMusicaScreen() {
  const router = useRouter();
  const [uri, setUri] = useState<string | null>(null);
  const [nomeOriginal, setNomeOriginal] = useState("");
  const [nome, setNome] = useState("");
  const [processando, setProcessando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const [alerta, setAlerta] = useState<Alerta | null>(null);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [nomeMusica, setNomeMusica] = useState("");
  const [volumeVideo, setVolumeVideo] = useState(100);
  const [volumeMusica, setVolumeMusica] = useState(100);
  const [manterAudio, setManterAudio] = useState(true);
  const [repetirMusica, setRepetirMusica] = useState(true);
  const musica = useAudioPlayer(audioUri);
  const statusMusica = useAudioPlayerStatus(musica);
  const player = useVideoPlayer(uri);
  const playerResultado = useVideoPlayer(resultado);
  const { isPlaying } = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });

  function limparResultado() {
    playerResultado.pause();
    setResultado(null);
  }
  function erro(titulo: string, e: unknown, mensagem: string) {
    setAlerta({
      titulo,
      mensagem: e instanceof Error ? e.message : mensagem,
      tipo: "erro",
    });
  }
  async function selecionar() {
    try {
      const arquivo = await selecionarArquivo("video/*");
      if (!arquivo) return;
      player.pause();
      musica.pause();
      limparResultado();
      setUri(arquivo.uri);
      setNomeOriginal(arquivo.name);
      setNome(arquivo.name.replace(/\.[^.]+$/, "") + "_com_musica");
    } catch (e) {
      erro("Erro", e, "Não foi possível selecionar o vídeo.");
    }
  }
  async function selecionarMusica() {
    try {
      const arquivo = await selecionarArquivo("audio/*");
      if (!arquivo) return;
      musica.pause();
      player.pause();
      limparResultado();
      setAudioUri(arquivo.uri);
      setNomeMusica(arquivo.name);
    } catch (e) {
      erro("Erro", e, "Não foi possível selecionar a música.");
    }
  }

  function volume(titulo: string, valor: number, alterar: (v: number) => void) {
    return (
      <View style={styles.volumeRow}>
        <Text style={styles.volumeLabel}>{titulo}</Text>
        <TouchableOpacity disabled={processando || valor === 0} style={styles.step} onPress={() => { limparResultado(); alterar(Math.max(0, valor - 10)); }}>
          <Ionicons name="remove" size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.volumeValue}>{valor}%</Text>
        <TouchableOpacity disabled={processando || valor === 200} style={styles.step} onPress={() => { limparResultado(); alterar(Math.min(200, valor + 10)); }}>
          <Ionicons name="add" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>
    );
  }

  async function exportar() {
    if (!uri || !audioUri || processando) return;
    if (!nome.trim()) {
      setAlerta({
        titulo: "Atenção",
        mensagem: "Informe o nome do arquivo.",
        tipo: "atencao",
      });
      return;
    }
    player.pause();
    musica.pause();
    limparResultado();
    setProcessando(true);
    try {
      const arquivo = await adicionarMusica(
        uri, audioUri, volumeVideo / 100, volumeMusica / 100,
        manterAudio, repetirMusica, nome.trim(),
      );
      setResultado(arquivo);
      setAlerta({
        titulo: "Sucesso",
        mensagem: "Música adicionada com sucesso!",
        tipo: "sucesso",
      });
    } catch (e) {
      erro("Erro ao adicionar música", e, "Não foi possível adicionar a música.");
    } finally {
      setProcessando(false);
    }
  }
  async function salvar() {
    if (!resultado || salvando) return;

    setSalvando(true);
    try {
      const arquivo = await salvarMidia(
        resultado,
        `${nome.trim().replace(/\.mp4$/i, "")}.mp4`,
        "video/mp4"
      );

      setAlerta({
        titulo: "Vídeo salvo",
        mensagem: `Arquivo salvo em:\n${arquivo.caminho}`,
        tipo: "sucesso",
      });
    } catch (e) {
      erro("Erro", e, "Não foi possível salvar o vídeo.");
    } finally {
      setSalvando(false);
    }
  }

  async function compartilhar() {
    if (!resultado) return;
    try {
      if (!(await Sharing.isAvailableAsync())) {
        setAlerta({
          titulo: "Atenção",
          mensagem: "Compartilhamento indisponível.",
          tipo: "atencao",
        });
        return;
      }
      await Sharing.shareAsync(resultado, {
        mimeType: "video/mp4",
        dialogTitle: "Compartilhar vídeo",
      });
    } catch (e) {
      erro("Erro", e, "Não foi possível compartilhar o vídeo.");
    }
  }

  return (
    <Screen scroll={false} comBarra={false}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.title}>Adicionar Música</Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.conteudo,
          uri && !resultado && styles.conteudoExpandido,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.selectionRow}>
          <TouchableOpacity
            style={styles.selectCard}
            onPress={selecionar}
            disabled={processando}
            activeOpacity={0.8}
          >
            <Ionicons name="musical-notes-outline" size={32} color={colors.primary} />
            <Text style={styles.selectTitle}>
              {uri ? "Trocar vídeo" : "Selecionar vídeo"}
            </Text>
          </TouchableOpacity>
          {uri && (
            <TouchableOpacity
              style={styles.selectCard}
              onPress={selecionarMusica}
              disabled={processando}
              activeOpacity={0.8}
            >
              <Ionicons name="musical-note-outline" size={32} color={colors.primary} />
              <Text style={styles.selectTitle}>
                {audioUri ? "Trocar música" : "Selecionar música"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {uri && (
          <>
            <View style={styles.card}>
              <Text style={styles.fileName} numberOfLines={2}>
                {nomeOriginal}
              </Text>
              <VideoView
                player={player}
                style={styles.video}
                nativeControls
                contentFit="contain"
              />
              <TouchableOpacity
                style={styles.previewControl}
                disabled={processando}
                onPress={() => {
                  musica.pause();
                  playerResultado.pause();
                  if (isPlaying) player.pause();
                  else player.play();
                }}
              >
                <Ionicons
                  name={isPlaying ? "pause" : "play"}
                  size={22}
                  color={colors.primary}
                />
                <Text style={styles.optionText}>
                  {isPlaying ? "Pausar vídeo" : "Reproduzir vídeo"}
                </Text>
              </TouchableOpacity>
            </View>
            {audioUri && (
              <>
                <View style={styles.card}>
                  <View style={styles.volumeRow}>
                    <TouchableOpacity
                      style={styles.step}
                      disabled={processando}
                      onPress={() => {
                        player.pause();
                        playerResultado.pause();
                        if (statusMusica.playing) musica.pause();
                        else musica.play();
                      }}
                    >
                      <Ionicons name={statusMusica.playing ? "pause" : "play"} size={24} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.volumeLabel} numberOfLines={2}>{nomeMusica}</Text>
                  </View>
                  <View style={styles.volumeRow}>
                    <Text style={styles.volumeLabel}>Manter áudio original</Text>
                    <Switch value={manterAudio} disabled={processando} onValueChange={(v) => { limparResultado(); setManterAudio(v); }} />
                  </View>
                  {manterAudio && volume("Volume do vídeo", volumeVideo, setVolumeVideo)}
                  {volume("Volume da música", volumeMusica, setVolumeMusica)}
                  <View style={styles.volumeRow}>
                    <Text style={styles.volumeLabel}>Repetir música</Text>
                    <Switch value={repetirMusica} disabled={processando} onValueChange={(v) => { limparResultado(); setRepetirMusica(v); }} />
                  </View>
                </View>
                <View style={styles.card}>
                  <Text style={styles.sectionTitle}>Nome do arquivo</Text>
                  <View style={styles.inputCard}>
                    <TextInput
                      style={styles.input}
                      value={nome}
                      editable={!processando}
                      onChangeText={(texto) => {
                        limparResultado();
                        setNome(texto);
                      }}
                      placeholder="Nome do vídeo"
                      placeholderTextColor="#64748B"
                      selectTextOnFocus
                    />
                    <Text style={styles.extension}>.mp4</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.exportButton, processando && { opacity: 0.6 }]}
                    disabled={processando}
                    onPress={exportar}
                    activeOpacity={0.8}
                  >
                    {processando ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Ionicons name="musical-notes-outline" size={23} color="#FFFFFF" />
                    )}
                    <Text style={styles.exportText}>
                      {processando
                        ? "Adicionando música..."
                        : "Exportar vídeo com música"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </>
        )}
        {resultado && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Vídeo com música</Text>
            <Text style={styles.fileName}>
              {nome}.mp4
            </Text>
            <VideoView
              player={playerResultado}
              style={styles.video}
              nativeControls
              contentFit="contain"
            />
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.action}
                onPress={salvar}
                disabled={salvando}
              >
                <Ionicons
                  name="download-outline"
                  size={26}
                  color={colors.primary}
                />
                <Text style={styles.optionText}>
                  {salvando ? "Salvando..." : "Salvar vídeo"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.action} onPress={compartilhar}>
                <Ionicons
                  name="share-social-outline"
                  size={26}
                  color={colors.primary}
                />
                <Text style={styles.optionText}>Compartilhar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
      <StudioAlert
        visivel={alerta !== null}
        titulo={alerta?.titulo ?? ""}
        mensagem={alerta?.mensagem ?? ""}
        tipo={alerta?.tipo ?? "info"}
        onFechar={() => setAlerta(null)}
      />
    </Screen>
  );
}
const styles = StyleSheet.create({
  header: {
    minHeight: 45,
    flexDirection: "row",
    alignItems: "center",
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
  scroll: {
    flex: 1,
    minHeight: 0,
    marginTop: 0,
    marginBottom: 0,
  },
  conteudo: {
    gap: 8,
    paddingTop: 13,
    paddingBottom: 6,
  },
  conteudoExpandido: {
    flexGrow: 1,
    justifyContent: "space-between",
  },
  selectionRow: {
    flexDirection: "row",
    gap: 8,
  },
  selectCard: {
    flex: 1,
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
  volumeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 34,
  },
  volumeLabel: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
  },
  volumeValue: {
    width: 50,
    textAlign: "center",
    fontFamily: fonts.semibold,
    color: colors.text,
  },
  step: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(219,234,254,0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(219,234,254,0.85)",
  },
  infoText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.text,
  },
  card: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 8,
    gap: 4,
  },
  fileName: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
    textAlign: "center",
  },
  sectionTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.text,
  },
  video: {
    width: "100%",
    aspectRatio: 2.5,
    backgroundColor: "#000000",
    borderRadius: 16,
  },
  previewControl: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    backgroundColor: "rgba(219,234,254,0.85)",
  },
  row: {
    flexDirection: "row",
    gap: 6,
  },
  optionText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.text,
  },
  inputCard: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 12,
    backgroundColor: "rgba(255,255,255,0.85)",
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
  },
  exportText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: "#FFFFFF",
  },
  action: {
    ...card3D,
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    minHeight: 65,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
});
