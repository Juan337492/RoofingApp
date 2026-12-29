import { StyleSheet } from 'react-native';

import type { WebImgProps } from '@/components/web-img';

/**
 * Emits a real static SSR <img> on web so the browser preload scanner discovers
 * images immediately instead of waiting for expo-image's post-hydration useEffect.
 */
export function WebImg({
  webSrc,
  webSrcSet,
  webSizes,
  width,
  height,
  style,
  contentFit = 'contain',
  accessibilityLabel,
  eager = false,
  highPriority = false,
}: WebImgProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const css: React.CSSProperties = {
    display: 'block',
    objectFit: contentFit === 'fill' ? 'fill' : contentFit === 'cover' ? 'cover' : 'contain',
    width: (flat.width as React.CSSProperties['width']) ?? width,
    height: (flat.height as React.CSSProperties['height']) ?? height,
    position: flat.position as React.CSSProperties['position'],
    top: flat.top as React.CSSProperties['top'],
    right: flat.right as React.CSSProperties['right'],
    bottom: flat.bottom as React.CSSProperties['bottom'],
    left: flat.left as React.CSSProperties['left'],
    borderRadius: flat.borderRadius as React.CSSProperties['borderRadius'],
  };
  return (
    <img
      src={webSrc}
      srcSet={webSrcSet}
      sizes={webSizes}
      width={width}
      height={height}
      alt={accessibilityLabel ?? ''}
      aria-hidden={accessibilityLabel ? undefined : true}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      {...(highPriority ? ({ fetchPriority: 'high' } as object) : {})}
      style={css}
    />
  );
}
