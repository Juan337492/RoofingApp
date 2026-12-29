import { Image, type ImageContentFit, type ImageSource } from 'expo-image';
import type { ImageStyle, StyleProp } from 'react-native';

export type WebImgProps = {
  /** Native require(...) asset source. */
  nativeSource: ImageSource;
  /** Optimized public/ URL for static SSR <img> on web (e.g. '/images/logo-mark.webp'). */
  webSrc: string;
  webSrcSet?: string;
  webSizes?: string;
  width?: number;
  height?: number;
  style?: StyleProp<ImageStyle>;
  contentFit?: ImageContentFit;
  accessibilityLabel?: string;
  eager?: boolean;
  highPriority?: boolean;
};

export function WebImg({ nativeSource, style, contentFit = 'contain', accessibilityLabel }: WebImgProps) {
  return <Image source={nativeSource} style={style} contentFit={contentFit} accessibilityLabel={accessibilityLabel} />;
}
