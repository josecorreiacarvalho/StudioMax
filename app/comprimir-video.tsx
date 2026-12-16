import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useVideoPlayer, VideoView } from "expo-video";
import * as MediaLibrary from "expo-media-library/legacy";
import * as Sharing from "expo-sharing";

import Screen from "../components/Screen";
import StudioAlert from "../components/StudioAlert";
import { colors, fonts, card3D } from "../lib/theme";

import {
  selecionarArquivo,
  comprimirVideo,
  NivelCompressao,
  ResolucaoVideo,
  ResultadoCompressao,
} from "../modules/media-engine";

const niveis: {
  valor: NivelCompressao;
  titulo: string;
  descricao: string;
}[] = [
  {
    valor: "leve",
    titulo: "Leve",
    descricao: "Maior qualidade",
  },
  {
    valor: "media",
    titulo: "Média",
    descricao: "Equilibrada",
  },
  {
    valor: "alta",
    titulo: "Alta",
    descricao: "Menor tamanho",
  },
];

const resolucoes: {
  valor: ResolucaoVideo;
  titulo: string;
}[] = [
  { valor: 0, titulo: "Original" },
  { valor: 1080, titulo: "1080p" },
  { valor: 720, titulo: "720p" },
  { valor: 480, titulo: "480p" },
  { valor: 360, titulo: "360p" },
];

function formatarTamanho(bytes: number) {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  return `${(bytes / 1024).toFixed(2)} KB`;
}

export default function ComprimirVideo() {
  const router = useRouter();

  const [uri, setUri] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [nivel, setNivel] = useState<NivelCompressao>("media");
  const [resolucao, setResolucao] = useState<ResolucaoVideo>(0);
  const [processando, setProcessando] = useState(false);

  const [resultado, setResultado] =
    useState<ResultadoCompressao | null>(null);

  const [alerta, setAlerta] = useState<{
    titulo: string;
    mensagem: string;
    tipo: "sucesso" | "erro" | "atencao" | "info";
  } | null>(null);

  const player = useVideoPlayer(uri);

  const playerResultado = useVideoPlayer(
    resultado?.uri ?? null
  );

  async function selecionar() {
    try {
      const arquivo = await selecionarArquivo("video/*");

      if (!arquivo) return;

      player.pause();
      playerResultado.pause();

      setUri(arquivo.uri);
      setNome(arquivo.name);
      setResultado(null);
    } catch (erro) {
      setAlerta({
        titulo: "Atenção",
        mensagem:
          erro instanceof Error
            ? erro.message
            : "Não foi possível selecionar o vídeo.",
        tipo: "erro",
      });
    }
  }

  async function comprimir() {
    if (!uri || processando) return;

    player.pause();
    playerResultado.pause();

    setProcessando(true);
    setResultado(null);

    try {
      const arquivo = await comprimirVideo(
        uri,
        nivel,
        resolucao
      );

      setResultado(arquivo);

      setAlerta({
        titulo: "Compressão concluída",
        mensagem: "O vídeo foi processado com sucesso.",
        tipo: "sucesso",
      });
    } catch (erro) {
      setAlerta({
        titulo: "Erro na compressão",
        mensagem:
          erro instanceof Error
            ? erro.message
            : "Não foi possível comprimir o vídeo.",
        tipo: "erro",
      });
    } finally {
      setProcessando(false);
    }
  }

  async function salvar() {
    if (!resultado) return;

    try {
      const permissao =
        await MediaLibrary.requestPermissionsAsync();

      if (!permissao.granted) {
        setAlerta({
          titulo: "Permissão necessária",
          mensagem: "Permita o acesso à biblioteca de mídia.",
          tipo: "atencao",
        });
        return;
      }

      await MediaLibrary.saveToLibraryAsync(resultado.uri);

      setAlerta({
        titulo: "Vídeo salvo",
        mensagem: "O vídeo foi salvo na galeria.",
        tipo: "sucesso",
      });
    } catch {
      setAlerta({
        titulo: "Erro",
        mensagem: "Não foi possível salvar o vídeo.",
        tipo: "erro",
      });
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

      await Sharing.shareAsync(resultado.uri, {
        mimeType: "video/mp4",
        dialogTitle: "Compartilhar vídeo",
      });
    } catch {
      setAlerta({
        titulo: "Erro",
        mensagem: "Não foi possível compartilhar o vídeo.",
        tipo: "erro",
      });
    }
  }

  return (
    <Screen scroll={false} comBarra={false}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.voltar}
          onPress={() => router.back()}
        >
          <Ionicons
            name="arrow-back"
            size={27}
            color="#FFFFFF"
          />
        </TouchableOpacity>

        <Text style={styles.titulo}>Comprimir Vídeo</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.conteudo,
          uri && !resultado && styles.conteudoExpandido,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.selectCard}
          onPress={selecionar}
          disabled={processando}
          activeOpacity={0.8}
        >
          <Ionicons
            name="folder-open-outline"
            size={32}
            color={colors.primary}
          />

          <Text style={styles.selecionarTitulo}>
            {uri ? "Trocar vídeo" : "Selecionar vídeo"}
          </Text>

        </TouchableOpacity>

        {uri && (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitulo}>
                Vídeo original
              </Text>

              <Text style={styles.nome} numberOfLines={2}>
                {nome}
              </Text>

              <VideoView
                player={player}
                style={styles.video}
                nativeControls
                contentFit="contain"
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitulo}>
                Nível de compressão
              </Text>

              <View style={styles.niveis}>
                {niveis.map((item) => (
                  <TouchableOpacity
                    key={item.valor}
                    disabled={processando}
                    onPress={() => {
                      setNivel(item.valor);
                      setResultado(null);
                    }}
                    style={[
                      styles.nivel,
                      nivel === item.valor &&
                        styles.selecionado,
                    ]}
                  >
                    <Text
                      style={[
                        styles.nivelTitulo,
                        nivel === item.valor &&
                          styles.textoSelecionado,
                      ]}
                    >
                      {item.titulo}
                    </Text>

                    <Text
                      style={[
                        styles.nivelDescricao,
                        nivel === item.valor &&
                          styles.textoSelecionado,
                      ]}
                    >
                      {item.descricao}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitulo}>
                Resolução do vídeo
              </Text>

              <View style={styles.resolucoes}>
                {resolucoes.map((item) => (
                  <TouchableOpacity
                    key={item.valor}
                    disabled={processando}
                    onPress={() => {
                      setResolucao(item.valor);
                      setResultado(null);
                    }}
                    style={[
                      styles.resolucao,
                      resolucao === item.valor &&
                        styles.selecionado,
                    ]}
                  >
                    <Text
                      style={[
                        styles.resolucaoTexto,
                        resolucao === item.valor &&
                          styles.textoSelecionado,
                      ]}
                    >
                      {item.titulo}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[
                styles.botaoComprimir,
                processando && { opacity: 0.7 },
              ]}
              disabled={processando}
              onPress={comprimir}
              activeOpacity={0.8}
            >
              {processando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Ionicons
                  name="contract-outline"
                  size={25}
                  color="#FFFFFF"
                />
              )}

              <Text style={styles.botaoTexto}>
                {processando
                  ? "Comprimindo vídeo..."
                  : "Comprimir vídeo"}
              </Text>
            </TouchableOpacity>

            {resultado && (
              <>
                <View style={styles.card}>
                  <Text style={styles.cardTitulo}>
                    Resultado da compressão
                  </Text>

                  <View style={styles.comparacao}>
                    <View style={styles.tamanhoCard}>
                      <Ionicons
                        name="film-outline"
                        size={28}
                        color={colors.muted}
                      />

                      <Text style={styles.descricao}>
                        Original
                      </Text>

                      <Text style={styles.tamanho}>
                        {formatarTamanho(
                          resultado.tamanhoOriginal
                        )}
                      </Text>
                    </View>

                    <Ionicons
                      name="arrow-forward"
                      size={24}
                      color={colors.primary}
                    />

                    <View style={styles.tamanhoCard}>
                      <Ionicons
                        name="contract-outline"
                        size={28}
                        color="#16A34A"
                      />

                      <Text style={styles.descricao}>
                        Comprimido
                      </Text>

                      <Text
                        style={[
                          styles.tamanho,
                          { color: "#16A34A" },
                        ]}
                      >
                        {formatarTamanho(
                          resultado.tamanhoFinal
                        )}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.economia}>
                    <Ionicons
                      name={
                        resultado.reducao >= 0
                          ? "trending-down"
                          : "trending-up"
                      }
                      size={30}
                      color={
                        resultado.reducao >= 0
                          ? "#16A34A"
                          : "#D97706"
                      }
                    />

                    <Text
                      style={[
                        styles.economiaTexto,
                        resultado.reducao < 0 && {
                          color: "#D97706",
                        },
                      ]}
                    >
                      {Math.abs(resultado.reducao).toFixed(1)}%
                      {resultado.reducao >= 0
                        ? " de redução"
                        : " de aumento"}
                    </Text>
                  </View>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardTitulo}>
                    Vídeo comprimido
                  </Text>

                  <VideoView
                    player={playerResultado}
                    style={styles.video}
                    nativeControls
                    contentFit="contain"
                  />
                </View>

                <View style={styles.acoes}>
                  <TouchableOpacity
                    style={styles.acao}
                    onPress={salvar}
                  >
                    <Ionicons
                      name="download-outline"
                      size={30}
                      color={colors.primary}
                    />

                    <Text style={styles.acaoTexto}>
                      Salvar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.acao}
                    onPress={compartilhar}
                  >
                    <Ionicons
                      name="share-social-outline"
                      size={30}
                      color={colors.primary}
                    />

                    <Text style={styles.acaoTexto}>
                      Compartilhar
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </>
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
    minHeight: 65,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  voltar: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },

  titulo: {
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
    paddingTop: 0,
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

  selecionarTitulo: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    color: colors.text,
  },

  descricao: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    textAlign: "center",
  },

  card: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 10,
    gap: 8,
  },

  cardTitulo: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.text,
  },

  nome: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.muted,
  },

  video: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000000",
    borderRadius: 16,
    overflow: "hidden",
  },

  niveis: {
    flexDirection: "row",
    gap: 8,
  },

  nivel: {
    ...card3D,
    flex: 1,
    minHeight: 60,
    backgroundColor: "#E2E8F0",
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    padding: 5,
    gap: 4,
  },

  nivelTitulo: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.text,
  },

  nivelDescricao: {
    fontFamily: fonts.regular,
    fontSize: 9,
    color: colors.muted,
    textAlign: "center",
  },

  selecionado: {
    backgroundColor: colors.primary,
    borderBottomColor: "#003A91",
  },

  textoSelecionado: {
    color: "#FFFFFF",
  },

  resolucoes: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  resolucao: {
    ...card3D,
    flexGrow: 1,
    minWidth: 55,
    minHeight: 38,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },

  resolucaoTexto: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.text,
  },

  botaoComprimir: {
    ...card3D,
    backgroundColor: colors.primary,
    borderRadius: 18,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  botaoTexto: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: "#FFFFFF",
  },

  comparacao: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  tamanhoCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.65)",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 5,
    alignItems: "center",
    gap: 5,
  },

  tamanho: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.text,
  },

  economia: {
    backgroundColor: "rgba(187,247,208,0.65)",
    borderRadius: 15,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  economiaTexto: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: "#15803D",
  },

  acoes: {
    flexDirection: "row",
    gap: 10,
  },

  acao: {
    ...card3D,
    flex: 1,
    minHeight: 75,
    backgroundColor: colors.card,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  acaoTexto: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text,
  },
});
