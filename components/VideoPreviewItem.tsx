import { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  useVideoPlayer,
  type VideoThumbnail,
} from "expo-video";

import { colors, fonts } from "../lib/theme";

type Props = {
  uri: string;
};

function formatarTempo(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const restante = total % 60;

  const tempo =
    `${String(minutos).padStart(2, "0")}:` +
    `${String(restante).padStart(2, "0")}`;

  return horas > 0
    ? `${String(horas).padStart(2, "0")}:${tempo}`
    : tempo;
}

export default function VideoPreviewItem({ uri }: Props) {
  const [miniatura, setMiniatura] =
    useState<VideoThumbnail | null>(null);

  const [duracao, setDuracao] = useState(0);

  const player = useVideoPlayer(uri);

  useEffect(() => {
    let ativo = true;
    let gerando = false;

    setMiniatura(null);
    setDuracao(0);

    async function carregarPreview(tempo: number) {
      if (!ativo || tempo <= 0 || gerando) return;

      gerando = true;
      setDuracao(tempo);

      try {
        const imagens =
          await player.generateThumbnailsAsync(
            [Math.min(tempo / 2, 1)],
            {
              maxWidth: 180,
              maxHeight: 120,
            },
          );

        if (ativo && imagens.length > 0) {
          setMiniatura(imagens[0]);
        }
      } catch {
        if (ativo) {
          setMiniatura(null);
        }
      } finally {
        gerando = false;
      }
    }

    const subscription = player.addListener(
      "sourceLoad",
      ({ duration }) => {
        void carregarPreview(duration);
      },
    );

    if (player.duration > 0) {
      void carregarPreview(player.duration);
    }

    return () => {
      ativo = false;
      subscription.remove();
    };
  }, [player, uri]);

  return (
    <View style={styles.container}>
      {miniatura ? (
        <Image
          source={miniatura}
          style={styles.imagem}
          contentFit="cover"
        />
      ) : (
        <View style={styles.placeholder}>
          <Ionicons
            name="film-outline"
            size={30}
            color={colors.primary}
          />
        </View>
      )}

      <View style={styles.duracaoCard}>
        <Text style={styles.duracaoTexto}>
          {duracao > 0
            ? formatarTempo(duracao)
            : "--:--"}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 85,
    height: 65,
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: "#E2E8F0",
  },

  imagem: {
    width: "100%",
    height: "100%",
  },

  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  duracaoCard: {
    position: "absolute",
    right: 3,
    bottom: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: "rgba(0,0,0,0.70)",
  },

  duracaoTexto: {
    fontFamily: fonts.medium,
    fontSize: 10,
    color: "#FFFFFF",
  },
});