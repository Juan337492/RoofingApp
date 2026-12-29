import { useGT } from 'gt-react-native';
import { ScrollView, View } from 'react-native';

import { Footer } from '@/components/footer';
import { Header } from '@/components/header';
import { SiteSeo } from '@/components/seo';
import { CtaBand } from '@/components/sections';
import { Colors } from '@/constants/theme';

/** Page shell: header on top, content, orange call-to-action band, footer. */
export function Screen({
  children,
  ctaTitle,
  ctaMark,
  overlay,
}: {
  children: React.ReactNode;
  ctaTitle?: string;
  /** Leaves room in the call-to-action band for the logo the home page's lines draw. */
  ctaMark?: boolean;
  overlay?: React.ReactNode;
}) {
  const gt = useGT();
  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <SiteSeo />
      <Header />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} directionalLockEnabled>
        {children}
        <View style={{ flex: 1 }} />
        <CtaBand
          mark={ctaMark}
          title={ctaTitle ?? gt('Get your free roof inspection')}
          subtitle={gt('No obligation. You get a photo report of everything we find.')}
        />
        <Footer />
        {overlay}
      </ScrollView>
    </View>
  );
}
