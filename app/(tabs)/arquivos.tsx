import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import Screen from "../../components/Screen";
import StudioAlert from "../../components/StudioAlert";
import { colors, fonts, card3D } from "../../lib/theme";

import {
  listarMidias,
  abrirMidia,
  compartilharMidia,
  type MidiaSalva,
} from "../../modules/media-engine";

function formatarTamanho(valor: string) {
  const bytes = Number(valor) || 0;

  if (bytes >= 1024 ** 3) {
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  }

  if (bytes >= 1024 ** 2) {
    return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  }

  return `${(bytes / 1024).toFixed(2)} KB`;
}

function formatarData(valor: string) {
  const data = new Date(Number(valor));

  if (Number.isNaN(data.getTime())) {
    return "";
  }

  return data.toLocaleDateString("pt-BR");
}

function obterIcone(tipo: MidiaSalva["tipo"]) {
  switch (tipo) {
    case "video":
      return "film-outline";

    case "audio":
      return "musical-notes-outline";

    case "imagem":
      return "image-outline";
  }
}

export default function ArquivosScreen() {
  const [arquivos, setArquivos] = useState<MidiaSalva[]>([]);
  const [carregando, setCarregando] = useState(true);

  const [alerta, setAlerta] = useState<{
    titulo: string;
    mensagem: string;
    tipo: "sucesso" | "erro" | "atencao" | "info";
  } | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);

    try {
      const lista = await listarMidias();

      setArquivos(lista);
    } catch (erro) {
      setAlerta({
        titulo: "Erro",
        mensagem:
          erro instanceof Error
            ? erro.message
            : "Não foi possível carregar os arquivos.",
        tipo: "erro",
      });
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregar();
    }, [carregar]),
  );
  async function abrirArquivo(arquivo: MidiaSalva) {
    try {
      await abrirMidia(arquivo.uri, arquivo.mimeType);
    } catch (erro) {
      setAlerta({
        titulo: "Erro",
        mensagem: "Não foi possível abrir o arquivo.",
        tipo: "erro",
      });
    }
  }

  async function compartilharArquivo(arquivo: MidiaSalva) {
    try {
      await compartilharMidia(arquivo.uri, arquivo.mimeType);
    } catch (erro) {
      setAlerta({
        titulo: "Erro",
        mensagem: "Não foi possível compartilhar o arquivo.",
        tipo: "erro",
      });
    }
  }

  function mostrarDetalhes(arquivo: MidiaSalva) {
    setAlerta({
      titulo: "Informações do arquivo",
      mensagem:
        `Nome: ${arquivo.nome}\n\n` +
        `Tamanho: ${formatarTamanho(arquivo.tamanho)}\n\n` +
        `Data: ${formatarData(arquivo.data)}\n\n` +
        `Localização:\n${arquivo.caminho}`,
      tipo: "info",
    });
  }

  return (
    <Screen scroll={false}>
      <View style={styles.header}>
        <Ionicons name="folder-open-outline" size={45} color="#FFFFFF" />

        <Text style={styles.title}>Meus Arquivos</Text>

        <Text style={styles.subtitle}>
          Seus vídeos, áudios e imagens editados
        </Text>
      </View>

      <View style={styles.resumo}>
        <Ionicons name="folder-outline" size={25} color={colors.primary} />

        <Text style={styles.resumoTexto}>
          {arquivos.length}{" "}
          {arquivos.length === 1 ? "arquivo salvo" : "arquivos salvos"}
        </Text>

        <TouchableOpacity
          style={styles.atualizar}
          onPress={carregar}
          disabled={carregando}
          accessibilityLabel="Atualizar arquivos"
        >
          <Ionicons name="refresh-outline" size={25} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={carregando}
            onRefresh={carregar}
            colors={[colors.primary]}
          />
        }
      >
        {carregando && arquivos.length === 0 ? (
          <View style={styles.card}>
            <ActivityIndicator size="large" color={colors.primary} />

            <Text style={styles.description}>Carregando arquivos...</Text>
          </View>
        ) : arquivos.length === 0 ? (
          <View style={styles.card}>
            <Ionicons
              name="folder-open-outline"
              size={60}
              color={colors.primary}
            />

            <Text style={styles.cardTitle}>Nenhum arquivo</Text>

            <Text style={styles.description}>
              Os vídeos, áudios e imagens salvos pelo StudioMax aparecerão aqui.
            </Text>
          </View>
        ) : (
          arquivos.map((arquivo) => (
            <TouchableOpacity
              key={arquivo.id}
              style={styles.arquivoCard}
              activeOpacity={0.8}
              onPress={() => abrirArquivo(arquivo)}
            >
              <View style={styles.miniatura}>
                {arquivo.tipo === "imagem" ? (
                  <Image
                    source={{ uri: arquivo.uri }}
                    style={styles.imagem}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons
                    name={obterIcone(arquivo.tipo)}
                    size={32}
                    color={colors.primary}
                  />
                )}
              </View>

              <View style={styles.arquivoInfo}>
                <Text style={styles.arquivoNome} numberOfLines={2}>
                  {arquivo.nome}
                </Text>

                <Text style={styles.arquivoDetalhes}>
                  {formatarTamanho(arquivo.tamanho)}
                  {" · "}
                  {formatarData(arquivo.data)}
                </Text>

                <Text style={styles.arquivoPasta} numberOfLines={1}>
                  {arquivo.pasta}
                </Text>
              </View>

                           <View style={styles.acoes}>
                <TouchableOpacity
                  style={styles.infoBotao}
                  onPress={() => compartilharArquivo(arquivo)}
                  accessibilityLabel="Compartilhar arquivo"
                >
                  <Ionicons
                    name="share-social-outline"
                    size={23}
                    color={colors.primary}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.infoBotao}
                  onPress={() => mostrarDetalhes(arquivo)}
                  accessibilityLabel="Informações do arquivo"
                >
                  <Ionicons
                    name="information-circle-outline"
                    size={25}
                    color={colors.primary}
                  />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))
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
    textAlign: "center",
  },

  resumo: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 18,
    minHeight: 52,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  resumoTexto: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.text,
  },

  atualizar: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },

  scroll: {
    flex: 1,
    minHeight: 0,
  },

  conteudo: {
    gap: 10,
    paddingTop: 2,
    paddingBottom: 12,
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

  arquivoCard: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 20,
    minHeight: 92,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  miniatura: {
    width: 65,
    height: 65,
    borderRadius: 14,
    backgroundColor: "rgba(219,234,254,0.85)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  imagem: {
    width: "100%",
    height: "100%",
  },

  arquivoInfo: {
    flex: 1,
    gap: 3,
  },

  arquivoNome: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.text,
  },

  arquivoDetalhes: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
  },

  arquivoPasta: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: colors.primary,
  },

  infoBotao: {
    width: 32,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

    acoes: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
