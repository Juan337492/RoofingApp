import { StyleSheet, View } from 'react-native';

/**
 * Pure CSS hero gradient scrim on web (styled responsively in global.css).
 * Eliminates expo-linear-gradient's bundle weight and web ResizeObserver + setState.
 */
export function HeroFade(_props: { isDesktop?: boolean }) {
  return <View {...({ dataSet: { heroFade: '' } } as object)} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]} />;
}
