import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useLayoutEffect } from 'react';
import { Platform } from 'react-native';

import { NativeFonts } from '@/components/native-fonts';
import { LayoutWidthProvider, useLayoutWidth } from '@/components/ui';
import { Colors } from '@/constants/theme';
import { LanguageProvider } from '@/i18n/language';

export default function RootLayout() {
  // Render immediately (required for static web rendering / SEO).
  // NativeFonts handles expo-font + SplashScreen on iOS/Android only (no-op on web).
  return (
    <LayoutWidthProvider>
      <LanguageProvider>
        <NativeFonts />
        <HydrationMarker />
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
            // Smooth native page transition: new page slides in from the right,
            // and swiping from the left edge goes back (iOS).
            animation: 'slide_from_right',
            animationDuration: 260,
            gestureEnabled: true,
          }}
        />
      </LanguageProvider>
    </LayoutWidthProvider>
  );
}

/**
 * Runs in the same commit that applies the real width, so the first-paint CSS
 * hands over to the app's own layout without a visible frame between.
 */
function HydrationMarker() {
  const layoutWidth = useLayoutWidth();
  useLayoutEffect(() => {
    if (Platform.OS === 'web' && layoutWidth > 0) {
      document.documentElement.setAttribute('data-hydrated', '');
    }
  }, [layoutWidth]);
  return null;
}
