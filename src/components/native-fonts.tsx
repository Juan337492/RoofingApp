import { FontDisplay, useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

SplashScreen.preventAutoHideAsync();

/* eslint-disable @typescript-eslint/no-require-imports */
const NATIVE_FONTS = {
  Barlow_400Regular: { uri: require('@expo-google-fonts/barlow/400Regular/Barlow_400Regular.ttf'), display: FontDisplay.SWAP },
  Barlow_500Medium: { uri: require('@expo-google-fonts/barlow/500Medium/Barlow_500Medium.ttf'), display: FontDisplay.SWAP },
  BarlowCondensed_500Medium: {
    uri: require('@expo-google-fonts/barlow-condensed/500Medium/BarlowCondensed_500Medium.ttf'),
    display: FontDisplay.SWAP,
  },
  BarlowCondensed_600SemiBold: {
    uri: require('@expo-google-fonts/barlow-condensed/600SemiBold/BarlowCondensed_600SemiBold.ttf'),
    display: FontDisplay.SWAP,
  },
  BarlowCondensed_700Bold: {
    uri: require('@expo-google-fonts/barlow-condensed/700Bold/BarlowCondensed_700Bold.ttf'),
    display: FontDisplay.SWAP,
  },
};

/**
 * Loads static TTF fonts on iOS/Android and hides the splash screen once ready.
 * Isolated in a leaf component so font-load state never re-renders RootLayout.
 */
export function NativeFonts() {
  const [fontsLoaded] = useFonts(NATIVE_FONTS);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  return null;
}
