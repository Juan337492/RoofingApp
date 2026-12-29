import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { firstPaint } from '@/components/ui';

export function HeroFade({ isDesktop }: { isDesktop: boolean }) {
  return (
    <View {...firstPaint('hero-fade')} style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <LinearGradient
        colors={['rgba(13, 13, 13, 0.97)', 'rgba(13, 13, 13, 0.9)', 'rgba(13, 13, 13, 0.3)', 'rgba(13, 13, 13, 0.05)']}
        locations={isDesktop ? [0, 0.4, 0.62, 1] : [0, 0.45, 0.75, 1]}
        start={{ x: 0, y: 0 }}
        end={isDesktop ? { x: 1, y: 0 } : { x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
