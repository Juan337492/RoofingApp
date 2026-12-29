import { type Href } from 'expo-router';
import { T, useGT, useMessages, Var } from 'gt-react-native';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { firstPaint, phoneLinkProps, PressableLink, useDesktopNativeOnly, type InteractionState } from '@/components/ui';
import { WebImg } from '@/components/web-img';
import { Site } from '@/constants/site';
import { Colors, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { locations } from '@/data/locations';
import { services } from '@/data/services';

function FooterLink({ label, href, onPress, phone }: { label: string; href?: Href; onPress?: () => void; phone?: boolean }) {
  const isDesktop = useDesktopNativeOnly();
  const style = (state: InteractionState) => [
    // Taller on phones so each link is a comfortable tap target (CSS scales to 3px on web >=820px).
    { paddingVertical: isDesktop ? 3 : 9, alignSelf: 'flex-start' as const },
    state.focused && { outlineColor: Colors.orange, outlineStyle: 'solid' as const, outlineWidth: 2, outlineOffset: 2 },
  ];
  const text = (state: InteractionState) => (
    <Text style={{ fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: state.hovered ? Colors.orange : Colors.textSecondary }}>
      {label}
    </Text>
  );
  return href ? (
    <PressableLink href={href} firstPaintName="footer-link" style={style}>
      {text}
    </PressableLink>
  ) : (
    <Pressable {...firstPaint('footer-link')} onPress={onPress} {...(phone ? phoneLinkProps() : {})} style={style}>
      {text}
    </Pressable>
  );
}

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  const isDesktop = useDesktopNativeOnly();
  return (
    // Two columns side by side on phones instead of one long stack.
    <View {...firstPaint('footer-col')} style={{ gap: Spacing.sm, ...(isDesktop ? { flex: 1, minWidth: 180 } : { width: '46%' }) }}>
      <Text role="heading" aria-level={2} style={{ fontFamily: Fonts.heading, fontSize: 20, color: Colors.white }}>
        {title}
      </Text>
      <View>{children}</View>
    </View>
  );
}

const footerPerfStyle =
  Platform.OS === 'web'
    ? ({ contentVisibility: 'auto', containIntrinsicBlockSize: 'auto 480px' } as object)
    : null;

export function Footer() {
  const insets = useSafeAreaInsets();
  const isDesktop = useDesktopNativeOnly();
  const gt = useGT();
  const m = useMessages();
  return (
    <View
      role="contentinfo"
      style={[{ backgroundColor: '#080808', borderTopWidth: 1, borderTopColor: Colors.border, paddingBottom: insets.bottom }, footerPerfStyle]}>
      <View
        {...firstPaint('footer-inner')}
        style={{
          width: '100%',
          maxWidth: MaxContentWidth,
          alignSelf: 'center',
          paddingHorizontal: isDesktop ? Spacing.xl : Spacing.lg,
          paddingVertical: Spacing.xxl,
          gap: Spacing.xl,
        }}>
        <View {...firstPaint('footer-row')} style={{ flexDirection: isDesktop ? 'row' : 'column', gap: Spacing.xl, justifyContent: 'space-between' }}>
          <View style={{ gap: Spacing.md, maxWidth: 300 }}>
            <View {...firstPaint('footer-logo')} style={{ width: isDesktop ? 112 : 80, height: isDesktop ? 112 : 80 }}>
              <WebImg
                nativeSource={require('../../assets/images/logo.png')}
                webSrc="/images/logo-footer.webp"
                width={112}
                height={112}
                style={{ width: '100%', height: '100%' }}
                contentFit="contain"
                accessibilityLabel={gt('Dynamic Roofing, built to protect, built to last')}
              />
            </View>
            <View>
              <FooterLink label={Site.phoneDisplay} phone />
              <FooterLink label={Site.email} onPress={() => Linking.openURL(`mailto:${Site.email}`)} />
              <Text style={{ fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: Colors.textSecondary, paddingVertical: 3 }}>
                {Site.address}
              </Text>
            </View>
          </View>

          <View
            {...firstPaint('footer-cols')}
            style={{
              flex: isDesktop ? 3 : undefined,
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              rowGap: Spacing.xl,
              columnGap: isDesktop ? Spacing.xl : 0,
            }}>
            <Column title={gt('Services')}>
              {services.map((s) => (
                <FooterLink key={s.slug} label={m(s.name)} href={`/services/${s.slug}` as Href} />
              ))}
              <FooterLink label={gt('Compare shingles')} href="/shingles" />
            </Column>

            <Column title={gt('Areas we serve')}>
              {locations.map((l) => (
                <FooterLink key={l.slug} label={`${l.city}, GA`} href={`/locations/${l.slug}` as Href} />
              ))}
            </Column>

            <Column title={gt('Follow us')}>
              {Site.socials.map((s) => (
                <FooterLink key={s.label} label={s.label} onPress={() => Linking.openURL(s.url)} />
              ))}
            </Column>
          </View>
        </View>

        <Text style={{ fontFamily: Fonts.body, fontSize: 13, lineHeight: 20, color: Colors.granule }}>
          <T>
            {'©'} <Var>{new Date().getFullYear()}</Var> <Var>{Site.name}</Var>. Licensed and insured. GAF Certified and Atlas Pro+ Gold
            contractor.
          </T>
        </Text>
      </View>
    </View>
  );
}
