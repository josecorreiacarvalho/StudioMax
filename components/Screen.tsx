import { ReactNode } from "react";
import {
  ImageBackground,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  children: ReactNode;
  scroll?: boolean;
  comBarra?: boolean;
};

export default function Screen({
  children,
  scroll = true,
  comBarra = true,
}: Props) {
  const insets = useSafeAreaInsets();

  const spacing = {
    paddingTop: insets.top + 10,
    paddingBottom: 0,
  };

  const margemInferior = comBarra
    ? scroll
      ? insets.bottom + 86
      : 78
    : insets.bottom + 8;

  return (
    <ImageBackground
      source={require("../assets/images/studiomax-fundo.png")}
      style={styles.background}
      resizeMode="cover"
    >
      {scroll ? (
        <ScrollView
          style={[
            styles.scroll,
            { marginBottom: margemInferior },
          ]}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            spacing,
          ]}
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.content,
            styles.fixed,
            spacing,
            { marginBottom: margemInferior },
          ]}
        >
          {children}
        </View>
      )}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },

  scroll: {
    flex: 1,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 10,
    gap: 12,
  },

  fixed: {
    flex: 1,
  },
});