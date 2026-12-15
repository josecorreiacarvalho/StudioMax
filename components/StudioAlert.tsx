import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { colors, fonts, card3D } from "../lib/theme";

type Props = {
  visivel: boolean;
  titulo: string;
  mensagem: string;
  tipo: "sucesso" | "erro" | "atencao" | "info";
  onFechar: () => void;
};

const configuracoes = {
  sucesso: {
    icone: "checkmark-circle",
    cor: "#16A34A",
  },
  erro: {
    icone: "close-circle",
    cor: "#DC2626",
  },
  atencao: {
    icone: "warning",
    cor: "#EAB308",
  },
  info: {
    icone: "information-circle",
    cor: "#0756C9",
  },
} as const;

export default function StudioAlert({
  visivel,
  titulo,
  mensagem,
  tipo,
  onFechar,
}: Props) {
  const config = configuracoes[tipo];

  return (
    <Modal
      visible={visivel}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onFechar}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Ionicons
            name={config.icone}
            size={58}
            color={config.cor}
          />

          <Text style={styles.titulo}>
            {titulo}
          </Text>

          <Text style={styles.mensagem}>
            {mensagem}
          </Text>

          <TouchableOpacity
            style={styles.botao}
            activeOpacity={0.8}
            onPress={onFechar}
          >
            <Text style={styles.botaoTexto}>
              OK
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },

  card: {
    ...card3D,
    width: "100%",
    maxWidth: 340,
    backgroundColor: "rgba(240,249,255,0.94)",
    borderRadius: 26,
    padding: 24,
    alignItems: "center",
    gap: 12,
  },

  titulo: {
    fontFamily: fonts.bold,
    fontSize: 21,
    color: colors.text,
    textAlign: "center",
  },

  mensagem: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 22,
    color: colors.muted,
    textAlign: "center",
  },

  botao: {
    ...card3D,
    width: "100%",
    minHeight: 48,
    backgroundColor: colors.primary,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },

  botaoTexto: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: "#FFFFFF",
  },
});