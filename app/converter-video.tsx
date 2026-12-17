import { useState } from "react";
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
import Ionicons from "@expo/vector-icons/Ionicons";
import { useVideoPlayer, VideoView } from "expo-video";
import * as Sharing from "expo-sharing";
import Screen from "../components/Screen";
import StudioAlert from "../components/StudioAlert";
import { colors, fonts, card3D } from "../lib/theme";
import {
  salvarMidia,
  selecionarArquivo,
  converterVideo,
  type FormatoVideo,
  type ResolucaoVideo,
} from "../modules/media-engine";

const formatos: FormatoVideo[] = ["mp4", "mkv", "avi", "mov", "webm"];
const resolucoes: ResolucaoVideo[] = [0, 1080, 720, 480, 360];
const mimeTypes: Record<FormatoVideo, string> = {
  mp4: "video/mp4",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  mov: "video/quicktime",
  webm: "video/webm",
};
type Alerta = {
  titulo: string;
  mensagem: string;
  tipo: "sucesso" | "erro" | "atencao" | "info";
};

export default function ConverterVideoScreen() {
  const router = useRouter();
  const [uri, setUri] = useState<string | null>(null);
  const [nomeOriginal, setNomeOriginal] = useState("");
  const [nome, setNome] = useState("");
  const [formato, setFormato] = useState<FormatoVideo>("mp4");
  const [resolucao, setResolucao] = useState<ResolucaoVideo>(0);
  const [processando, setProcessando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const [alerta, setAlerta] = useState<Alerta | null>(null);
  const player = useVideoPlayer(uri);
  const playerResultado = useVideoPlayer(resultado);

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
      limparResultado();
      setUri(arquivo.uri);
      setNomeOriginal(arquivo.name);
      setNome(arquivo.name.replace(/\.[^.]+$/, "") + "_convertido");
    } catch (e) {
      erro("Erro", e, "Não foi possível selecionar o vídeo.");
    }
  }
  async function converter() {
    if (!uri || processando) return;
    if (!nome.trim()) {
      setAlerta({
        titulo: "Atenção",
        mensagem: "Informe o nome do arquivo.",
        tipo: "atencao",
      });
      return;
    }
    player.pause();
    limparResultado();
    setProcessando(true);
    try {
      const arquivo = await converterVideo(
        uri,
        formato,
        resolucao,
        nome.trim(),
      );
      setResultado(arquivo);
      setAlerta({
        titulo: "Sucesso",
        mensagem: "Vídeo convertido com sucesso!",
        tipo: "sucesso",
      });
    } catch (e) {
      erro("Erro na conversão", e, "Não foi possível converter o vídeo.");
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
        `${nome.trim()}.${formato}`,
        mimeTypes[formato],
      );

      setAlerta({
        titulo: "Sucesso",
        mensagem: `Arquivo salvo em:\n${arquivo.caminho}`,
        tipo: "sucesso",
      });
    } catch (e) {
      setAlerta({
        titulo: "Erro",
        mensagem: e instanceof Error
          ? e.message
          : "Não foi possível salvar o vídeo.",
        tipo: "erro",
      });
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
        mimeType: mimeTypes[formato],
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
        <Text style={styles.title}>Converter Vídeo</Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.conteudo,
          uri && styles.conteudoExpandido,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          style={styles.selectCard}
          onPress={selecionar}
          disabled={processando}
          activeOpacity={0.8}
        >
          <Ionicons name="sync-outline" size={32} color={colors.primary} />
          <Text style={styles.selectTitle}>
            {uri ? "Trocar vídeo" : "Selecionar vídeo"}
          </Text>

        </TouchableOpacity>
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
            </View>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Formato do vídeo</Text>
              <View style={styles.row}>
                {formatos.map((item) => (
                  <TouchableOpacity
                    key={item}
                    disabled={processando}
                    style={[styles.option, formato === item && styles.active]}
                    onPress={() => {
                      limparResultado();
                      setFormato(item);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        formato === item && styles.activeText,
                      ]}
                    >
                      {item.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.sectionTitle}>Resolução do vídeo</Text>
              <View style={styles.row}>
                {resolucoes.map((item) => (
                  <TouchableOpacity
                    key={item}
                    disabled={processando}
                    style={[styles.option, resolucao === item && styles.active]}
                    onPress={() => {
                      limparResultado();
                      setResolucao(item);
                    }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        resolucao === item && styles.activeText,
                      ]}
                    >
                      {item === 0 ? "Original" : `${item}p`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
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
                <Text style={styles.extension}>.{formato}</Text>
              </View>
              <TouchableOpacity
                style={[styles.exportButton, processando && { opacity: 0.6 }]}
                disabled={processando}
                onPress={converter}
                activeOpacity={0.8}
              >
                {processando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="sync-outline" size={23} color="#FFFFFF" />
                )}
                <Text style={styles.exportText}>
                  {processando
                    ? "Convertendo vídeo..."
                    : "Converter e exportar vídeo"}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
        {resultado && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Vídeo convertido</Text>
            <Text style={styles.fileName}>
              {nome}.{formato}
            </Text>
            <VideoView
              player={playerResultado}
              style={styles.video}
              nativeControls
              contentFit="contain"
            />
            <View style={styles.row}>
              <TouchableOpacity style={styles.action} onPress={salvar} disabled={salvando}>
                <Ionicons
                  name="download-outline"
                  size={26}
                  color={colors.primary}
                />
                <Text style={styles.optionText}>{salvando ? "Salvando..." : "Salvar vídeo"}</Text>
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
    marginTop: 0,
    marginBottom: 0,
  },
  conteudo: {
    gap: 8,
    paddingTop: 13,
    paddingBottom: 0,
  },
  conteudoExpandido: {
    flexGrow: 1,
    justifyContent: "space-between",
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
    gap: 6,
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
    aspectRatio: 1.4,
    backgroundColor: "#000000",
    borderRadius: 16,
  },
  row: {
    flexDirection: "row",
    gap: 6,
  },
  option: {
    ...card3D,
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: colors.text,
  },
  active: {
    backgroundColor: colors.primary,
    borderBottomColor: "#063A87",
  },
  activeText: {
    color: "#FFFFFF",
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
