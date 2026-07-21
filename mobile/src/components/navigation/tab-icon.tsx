import type { ColorValue } from 'react-native';
import { StyleSheet, Text } from 'react-native';

type TabIconProps = {
  color: ColorValue;
  symbol: string;
};

export function TabIcon({ color, symbol }: TabIconProps) {
  return <Text style={[styles.icon, { color }]}>{symbol}</Text>;
}

const styles = StyleSheet.create({
  icon: {
    fontSize: 25,
    fontWeight: '900',
    lineHeight: 27,
  },
});
