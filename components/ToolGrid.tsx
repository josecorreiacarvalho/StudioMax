import Ionicons from "@expo/vector-icons/Ionicons";
import { ComponentProps } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { colors, fonts, card3D } from "../lib/theme";

export type ToolItem = {
  title: string;
  icon: ComponentProps<typeof Ionicons>["name"];
  onPress?: () => void;
};

type Props = {
  items: ToolItem[];
  columns?: 2 | 4;
};

export default function ToolGrid({ items, columns = 2 }: Props) {
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <TouchableOpacity
          key={item.title}
          activeOpacity={0.75}
          disabled={!item.onPress}
          onPress={item.onPress}
          style={[
            styles.card,
            {
              width: columns === 4 ? "23%" : "48%",
              minHeight: columns === 4 ? 90 : 108,
            },
          ]}
        >
          <Ionicons
            name={item.icon}
            size={columns === 4 ? 29 : 34}
            color={colors.primary}
          />

          <Text
            style={[
              styles.title,
              {
                fontSize: columns === 4 ? 10 : 13,
              },
            ]}
          >
            {item.title}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    width: "100%",
    alignSelf: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },

  card: {
    ...card3D,
    backgroundColor: colors.card,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    paddingVertical: 10,
    gap: 6,
  },

  title: {
    fontFamily: fonts.medium,
    color: colors.text,
    textAlign: "center",
  },
});