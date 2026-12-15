import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
} from "react-native";
import { Image } from "expo-image";
import type { VideoPlayer, VideoThumbnail } from "expo-video";
import { fonts } from "../lib/theme";

type Props = {
  player: VideoPlayer;
  duracao: number;
  inicio: number;
  fim: number;
  posicao: number;
  onInicioChange: (valor: number) => void;
  onFimChange: (valor: number) => void;
};

function formatarTempo(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));
  const minutos = Math.floor(total / 60);
  const restante = total % 60;

  return `${String(minutos).padStart(2, "0")}:${String(restante).padStart(2, "0")}`;
}

export default function VideoTimeline(props: Props) {
  const [largura, setLargura] = useState(0);
  const [miniaturas, setMiniaturas] = useState<VideoThumbnail[]>([]);
  const [posicaoManual, setPosicaoManual] = useState<number | null>(null);

  const dados = useRef({ ...props, largura });
  dados.current = { ...props, largura };

  const inicioArraste = useRef(0);
  const fimArraste = useRef(0);
  const posicaoArraste = useRef(0);

  useEffect(() => {
    let ativo = true;

    setMiniaturas([]);

    async function gerarMiniaturas() {
      if (props.duracao <= 0) return;

      try {
        const tempos = Array.from(
          { length: 10 },
          (_, i) => (props.duracao * i) / 10,
        );

        const imagens =
          await props.player.generateThumbnailsAsync(tempos, {
            maxWidth: 120,
            maxHeight: 100,
          });

        if (ativo) setMiniaturas(imagens);
      } catch {
        if (ativo) setMiniaturas([]);
      }
    }

    gerarMiniaturas();

    return () => {
      ativo = false;
    };
  }, [props.player, props.duracao]);

  const marcadorInicio = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,

      onPanResponderGrant: () => {
        inicioArraste.current = dados.current.inicio;
      },

      onPanResponderMove: (_, gesto) => {
        const d = dados.current;

        if (!d.largura || !d.duracao) return;

        const valor =
          inicioArraste.current +
          (gesto.dx / d.largura) * d.duracao;

        const novoInicio = Math.max(
          0,
          Math.min(d.fim - 0.1, valor),
        );

        d.onInicioChange(novoInicio);
        d.player.currentTime = novoInicio;
      },
    }),
  ).current;

  const marcadorFim = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,

      onPanResponderGrant: () => {
        fimArraste.current = dados.current.fim;
      },

      onPanResponderMove: (_, gesto) => {
        const d = dados.current;

        if (!d.largura || !d.duracao) return;

        const valor =
          fimArraste.current +
          (gesto.dx / d.largura) * d.duracao;

        const novoFim = Math.min(
          d.duracao,
          Math.max(d.inicio + 0.1, valor),
        );

        d.onFimChange(novoFim);
        d.player.currentTime = novoFim;
      },
    }),
  ).current;

  const marcadorPosicao = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,

      onPanResponderGrant: () => {
        const d = dados.current;

        posicaoArraste.current = Math.max(
          d.inicio,
          Math.min(d.fim, d.player.currentTime),
        );

        setPosicaoManual(posicaoArraste.current);
      },

      onPanResponderMove: (_, gesto) => {
        const d = dados.current;

        if (!d.largura || !d.duracao) return;

        const valor =
          posicaoArraste.current +
          (gesto.dx / d.largura) * d.duracao;

        const limite = Math.max(
          d.inicio,
          d.fim - 0.15,
        );

        const novaPosicao = Math.max(
          d.inicio,
          Math.min(limite, valor),
        );

        setPosicaoManual(novaPosicao);
        d.player.currentTime = novaPosicao;
      },

      onPanResponderRelease: () => {
        setPosicaoManual(null);
      },

      onPanResponderTerminate: () => {
        setPosicaoManual(null);
      },
    }),
  ).current;

  const duracao = props.duracao || 1;

  const xInicio = (props.inicio / duracao) * largura;
  const xFim = (props.fim / duracao) * largura;

  const posicao = posicaoManual ?? props.posicao;

  const xPosicao = Math.max(
    0,
    Math.min(largura, (posicao / duracao) * largura),
  );

  const toqueInicio = Math.max(
    0,
    Math.min(largura - 26, xInicio - 13),
  );

  const toqueFim = Math.max(
    0,
    Math.min(largura - 26, xFim - 13),
  );

  const toquePosicao = Math.max(
    0,
    Math.min(largura - 24, xPosicao - 12),
  );

  return (
    <View style={styles.container}>
      <View style={styles.tempos}>
        <Text style={styles.tempo}>
          Início: {formatarTempo(props.inicio)}
        </Text>

        <Text style={styles.tempo}>
          Fim: {formatarTempo(props.fim)}
        </Text>
      </View>

      <View style={styles.area}>
        <View
          style={styles.timeline}
          onLayout={(event) =>
            setLargura(event.nativeEvent.layout.width)
          }
        >
          <View style={styles.miniaturas}>
            {miniaturas.map((imagem, index) => (
              <Image
                key={index}
                source={imagem}
                style={styles.miniatura}
                contentFit="cover"
              />
            ))}
          </View>

          <View
            pointerEvents="none"
            style={[
              styles.sombra,
              {
                left: 0,
                width: xInicio,
              },
            ]}
          />

          <View
            pointerEvents="none"
            style={[
              styles.sombra,
              {
                left: xFim,
                width: Math.max(0, largura - xFim),
              },
            ]}
          />

          <View
            pointerEvents="none"
            style={[
              styles.selecao,
              {
                left: xInicio,
                width: Math.max(0, xFim - xInicio),
              },
            ]}
          />

          <View
            {...marcadorPosicao.panHandlers}
            style={[
              styles.areaPosicao,
              {
                left: toquePosicao,
              },
            ]}
          >
            <View
              pointerEvents="none"
              style={[
                styles.indicador,
                {
                  left: xPosicao - toquePosicao - 1,
                },
              ]}
            />
          </View>

          <View
            {...marcadorInicio.panHandlers}
            style={[
              styles.areaToque,
              {
                left: toqueInicio,
              },
            ]}
          >
            <View
              pointerEvents="none"
              style={[
                styles.marcador,
                {
                  left: xInicio - toqueInicio - 6,
                },
              ]}
            >
              <View style={styles.traco} />
              <View style={styles.traco} />
            </View>
          </View>

          <View
            {...marcadorFim.panHandlers}
            style={[
              styles.areaToque,
              {
                left: toqueFim,
              },
            ]}
          >
            <View
              pointerEvents="none"
              style={[
                styles.marcador,
                {
                  left: xFim - toqueFim - 6,
                },
              ]}
            >
              <View style={styles.traco} />
              <View style={styles.traco} />
            </View>
          </View>
        </View>
      </View>

      <View style={styles.tempos}>
        <Text style={styles.tempo}>00:00</Text>

        <Text style={styles.tempo}>
          {formatarTempo(props.duracao)}
        </Text>
      </View>

      <Text style={styles.duracao}>
        Duração selecionada:{" "}
        {formatarTempo(props.fim - props.inicio)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: 10,
    paddingVertical: 8,
  },

  area: {
    width: "100%",
    paddingHorizontal: 6,
    paddingVertical: 8,
  },

  timeline: {
    width: "100%",
    height: 95,
    borderRadius: 8,
    backgroundColor: "#334155",
  },

  miniaturas: {
    flex: 1,
    flexDirection: "row",
    borderRadius: 8,
    overflow: "hidden",
  },

  miniatura: {
    flex: 1,
    height: "100%",
  },

  sombra: {
    position: "absolute",
    top: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.65)",
  },

  selecao: {
    position: "absolute",
    top: -2,
    bottom: -2,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: "#16A34A",
  },

  areaToque: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 26,
    zIndex: 10,
  },

  marcador: {
    position: "absolute",
    top: -4,
    bottom: -4,
    width: 12,
    borderRadius: 4,
    backgroundColor: "#16A34A",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    elevation: 4,
  },

  traco: {
    width: 2,
    height: 16,
    borderRadius: 1,
    backgroundColor: "#FFFFFF",
  },

  areaPosicao: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 24,
    zIndex: 8,
  },

  indicador: {
    position: "absolute",
    top: -5,
    bottom: -5,
    width: 2,
    backgroundColor: "#FFFFFF",
  },

  tempos: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  tempo: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: "#334155",
  },

  duracao: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: "#15803D",
    textAlign: "center",
  },
});