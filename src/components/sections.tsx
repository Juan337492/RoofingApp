import { msg, T, useGT, useMessages } from 'gt-react-native';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { ShingleField } from '@/components/shingle-field';
import { hasLine, useLane } from '@/components/full-run';
import { anchor, ROOF } from '@/components/line-geometry';
import { Body, firstPaint, Heading, OrangeButton, PhoneLettering, Section, Stars, useDesktopNativeOnly, useIsDesktop, useLayoutWidth, useTone, type InteractionState } from '@/components/ui';
import { WebImg } from '@/components/web-img';
import { Site } from '@/constants/site';
import { Colors, Fonts, Spacing } from '@/constants/theme';
import type { Faq } from '@/data/services';

/**
 * Closing call to action on the logo orange, over a roof that shingles itself. With
 * `mark` it leaves room for the logo the home page's lines close into: between the
 * two columns when they are wide enough, above the title otherwise.
 */
export function CtaBand({ title, subtitle, mark }: { title: string; subtitle?: string; mark?: boolean }) {
  const { markBelow, markWidth } = useLane();
  const width = useLayoutWidth();
  const between = mark && width >= 1000;
  const above = mark && !between;
  const isDesktop = useIsDesktop();
  const gt = useGT();
  return (
    <View style={{ backgroundColor: Colors.orange, overflow: 'hidden' }}>
      <ShingleField />
      <Section
        variant="transparent"
        style={{ paddingBottom: isDesktop ? Spacing.xxxl : Spacing.xxl, paddingTop: above ? markBelow + Spacing.lg : isDesktop ? Spacing.xxxl : Spacing.xxl }}>
        {above ? <View {...anchor('mark')} style={{ height: 0, alignSelf: 'stretch' }} /> : null}
        <View
          style={{
            // Keeps some of the band under the logo.
            minHeight: between ? markBelow + Spacing.xxl - 2 * Spacing.xxxl : undefined,
            flexDirection: isDesktop ? 'row' : 'column',
            justifyContent: 'space-between',
            alignItems: isDesktop ? 'flex-end' : 'flex-start',
            gap: Spacing.lg,
          }}>
          {/* Beside the logo, the two columns share the rest evenly so it stays centered. */}
          <View style={{ gap: Spacing.sm, flexShrink: 1, ...(between ? { flexGrow: 1, flexBasis: 0 } : null) }}>
            <Heading level={2}>{title}</Heading>
            {subtitle ? <Body style={{ color: '#FFE7D6' }}>{subtitle}</Body> : null}
          </View>
          {between ? <View {...anchor('mark')} style={{ width: markWidth, flexShrink: 0 }} /> : null}
          <View style={between ? { flexGrow: 1, flexShrink: 1, flexBasis: 0, alignItems: 'flex-end' } : null}>
            <View style={{ gap: Spacing.md, alignItems: 'flex-start' }}>
              <PhoneLettering color={Colors.white} size={between ? (width < 1160 ? 48 : 56) : undefined} />
              <OrangeButton variant="white" label={gt('Book a free inspection')} onPress={() => Linking.openURL(Site.calendlyUrl)} />
            </View>
          </View>
        </View>
      </Section>
    </View>
  );
}

const trustFacts = [
  { title: msg('Licensed and insured'), detail: msg('Every crew member, every job.') },
  { title: 'rating', detail: '' },
  { title: msg('On your side with insurance'), detail: msg('We meet your adjuster on the roof.') },
];

/** Google rating shown as stars beside a large score, instead of a sentence. */
export function RatingBadge() {
  const tone = useTone();
  const gt = useGT();
  return (
    <View style={{ gap: 2 }} aria-label={gt('Rated 5.0 out of 5 from 30 Google reviews')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ fontFamily: Fonts.display, fontSize: 34, lineHeight: 36, color: tone === 'light' ? Colors.ink : Colors.white }}>5.0</Text>
        <Stars size={22} />
      </View>
      <Text style={{ fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: tone === 'light' ? Colors.inkSecondary : Colors.textSecondary }}>
        <T>30 Google reviews</T>
      </Text>
    </View>
  );
}

export function TrustBar() {
  const isDesktop = useDesktopNativeOnly();
  const gt = useGT();
  const m = useMessages();

  return (
    <Section variant="raised" style={{ paddingVertical: Spacing.xl }}>
      <View
        {...firstPaint('trust-bar')}
        style={{
          flexDirection: isDesktop ? 'row' : 'column',
          alignItems: isDesktop ? 'center' : 'flex-start',
          gap: isDesktop ? Spacing.xxl : Spacing.lg,
        }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
          <WebImg
            nativeSource={require('../../assets/images/gaf-certified.png')}
            webSrc="/images/gaf-certified.webp"
            width={92}
            height={92}
            style={{ width: 92, height: 92 }}
            contentFit="contain"
            accessibilityLabel={gt('GAF Certified Residential Roofing Contractor')}
          />
          <WebImg
            nativeSource={require('../../assets/images/atlas-gold.png')}
            webSrc="/images/atlas-gold.webp"
            width={92}
            height={92}
            style={{ width: 92, height: 92 }}
            contentFit="contain"
            accessibilityLabel={gt('Atlas Pro Plus Gold certified contractor')}
          />
        </View>
        <View {...firstPaint('trust-facts')} style={{ flex: isDesktop ? 1 : undefined, flexDirection: isDesktop ? 'row' : 'column', gap: isDesktop ? Spacing.xl : Spacing.md }}>
          {trustFacts.map((fact) => (
            <View key={fact.title} {...firstPaint('trust-fact')} style={{ flex: isDesktop ? 1 : undefined, gap: 2 }}>
              {fact.title === 'rating' ? (
                <RatingBadge />
              ) : (
                <>
                  <Text style={{ fontFamily: Fonts.heading, fontSize: 22, color: Colors.white }}>{m(fact.title)}</Text>
                  <Text style={{ fontFamily: Fonts.body, fontSize: 15, lineHeight: 22, color: Colors.textSecondary }}>{m(fact.detail)}</Text>
                </>
              )}
            </View>
          ))}
        </View>
      </View>
    </Section>
  );
}

/** Numbered because the content is a real sequence; horizontal on desktop. */
export function ProcessSteps({ steps }: { steps: { title: string; description: string }[] }) {
  const isDesktop = useIsDesktop();
  const tone = useTone();
  const m = useMessages();
  return (
    <View role="list" style={{ flexDirection: isDesktop ? 'row' : 'column', gap: isDesktop ? Spacing.xl : Spacing.lg }}>
      {steps.map((step, i) => (
        <View
          role="listitem"
          key={step.title}
          style={{
            flex: isDesktop ? 1 : undefined,
            flexDirection: isDesktop ? 'column' : 'row',
            gap: isDesktop ? Spacing.sm : Spacing.md,
            borderTopWidth: isDesktop ? 3 : 0,
            borderTopColor: Colors.orange,
            paddingTop: isDesktop ? Spacing.md : 0,
          }}>
          <Text
            style={{
              fontFamily: Fonts.display,
              fontSize: isDesktop ? 56 : 44,
              lineHeight: isDesktop ? 56 : 44,
              color: Colors.orange,
              minWidth: isDesktop ? undefined : 32,
            }}>
            {i + 1}
          </Text>
          <View style={{ flex: isDesktop ? undefined : 1, gap: 6 }}>
            <Heading level={3}>{m(step.title)}</Heading>
            <Body style={{ color: tone === 'light' ? Colors.inkSecondary : Colors.textSecondary }}>{m(step.description)}</Body>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * The same steps set along the home page's line, which draws a numbered node over
 * each numeral. On wide screens they step down at the logo's roof slope, each text
 * above its node, and `children` sits in the space under the slope.
 */
export function ClaimPath({ steps, children }: { steps: { title: string; description: string }[]; children?: React.ReactNode }) {
  const isDesktop = useIsDesktop();
  const { offset, stroke, pitch } = useLane();
  const m = useMessages();
  const node = isDesktop ? stroke * 2 + 4 : 30;
  if (!hasLine) {
    return (
      <>
        <ProcessSteps steps={steps} />
        {children}
      </>
    );
  }
  return (
    <View style={{ gap: isDesktop ? 0 : Spacing.xl }}>
      <View role="list" style={{ gap: isDesktop ? 0 : Spacing.lg }}>
        {steps.map((step, i) => (
          <View
            role="listitem"
            key={step.title}
            {...anchor('step')}
            style={
              isDesktop
                ? {
                    width: pitch - 12,
                    marginLeft: i * pitch,
                    height: i ? pitch * ROOF : undefined,
                    justifyContent: 'flex-end',
                    paddingBottom: offset < 28 ? node / 2 + 4 : 10,
                  }
                : { flexDirection: 'row', gap: Spacing.md }
            }>
            <Text
              style={{
                fontFamily: Fonts.display,
                fontSize: node,
                lineHeight: node,
                width: isDesktop ? node : 32,
                textAlign: 'center',
                color: Colors.orange,
                ...(isDesktop ? { position: 'absolute', left: -offset - node / 2, bottom: -node / 2 } : null),
              }}>
              {i + 1}
            </Text>
            <View style={{ flex: isDesktop ? undefined : 1, gap: 6 }}>
              <Heading level={3}>{m(step.title)}</Heading>
              <Body>{m(step.description)}</Body>
            </View>
          </View>
        ))}
      </View>
      <View style={isDesktop ? { position: 'absolute', left: 0, bottom: 0 } : null}>{children}</View>
    </View>
  );
}

export function FaqAccordion({ faqs }: { faqs: Faq[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const tone = useTone();
  const ink = tone === 'light' ? Colors.ink : Colors.white;
  const rule = tone === 'light' ? '#C9CDD1' : Colors.border;
  const m = useMessages();
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: rule, maxWidth: 860 }}>
      {faqs.map((faq, i) => {
        const isOpen = open === i;
        return (
          <View key={faq.question} style={{ borderBottomWidth: 1, borderBottomColor: rule }}>
            <Pressable
              role="button"
              aria-expanded={isOpen}
              onPress={() => setOpen(isOpen ? null : i)}
              style={(state: InteractionState) => [
                { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 20, gap: Spacing.md },
                state.focused && { outlineColor: Colors.orange, outlineStyle: 'solid', outlineWidth: 3, outlineOffset: 2 },
              ]}>
              {(state: InteractionState) => (
                <>
                  <Text
                    style={{
                      flex: 1,
                      color: state.hovered ? Colors.orange : ink,
                      fontFamily: Fonts.bodyMedium,
                      fontSize: 18,
                      lineHeight: 26,
                    }}>
                    {m(faq.question)}
                  </Text>
                  <Text style={{ color: Colors.orange, fontSize: 26, lineHeight: 26, fontFamily: Fonts.body }}>{isOpen ? '−' : '+'}</Text>
                </>
              )}
            </Pressable>
            {isOpen ? (
              <View style={{ paddingBottom: 22, paddingRight: Spacing.xl }}>
                <Body>{m(faq.answer)}</Body>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** One review set large; the rest use ReviewCard. */
export function FeaturedReview({
  name,
  service,
  text,
  starSlot,
}: {
  name: string;
  service?: string;
  text: string;
  /** The home page's line draws these stars, so only keep their place (and their label). */
  starSlot?: boolean;
}) {
  const isDesktop = useIsDesktop();
  const tone = useTone();
  const m = useMessages();
  return (
    <View role="figure" style={{ gap: Spacing.md, maxWidth: 880 }}>
      {starSlot ? (
        <View {...anchor('stars')} style={isDesktop ? { position: 'absolute', opacity: 0 } : { height: 42, justifyContent: 'center', opacity: 0 }}>
          <Stars size={20} />
        </View>
      ) : (
        <Stars size={20} />
      )}
      <Text
        style={{
          fontFamily: Fonts.headingMedium,
          fontSize: isDesktop ? 34 : 26,
          lineHeight: isDesktop ? 42 : 33,
          color: tone === 'light' ? Colors.ink : Colors.white,
        }}>
        {'“'}
        {text}
        {'”'}
      </Text>
      <Text style={{ fontFamily: Fonts.bodyMedium, fontSize: 16, color: tone === 'light' ? Colors.inkSecondary : Colors.textSecondary }}>
        {name}
        {service ? `, ${m(service).toLowerCase()}` : ''}
      </Text>
    </View>
  );
}

export function ReviewCard({ name, place, text }: { name: string; place: string; text: string }) {
  const tone = useTone();
  const m = useMessages();
  return (
    <View
      role="figure"
      style={{
        flex: 1,
        minWidth: 260,
        gap: Spacing.sm,
        paddingTop: Spacing.md,
        borderTopWidth: 1,
        borderTopColor: tone === 'light' ? '#C9CDD1' : Colors.border,
      }}>
      <Stars />
      <Body style={{ color: tone === 'light' ? Colors.ink : Colors.white }}>
        {'“'}
        {text}
        {'”'}
      </Body>
      <Text style={{ fontFamily: Fonts.bodyMedium, color: tone === 'light' ? Colors.inkSecondary : Colors.textSecondary, fontSize: 15 }}>
        {name}, {m(place).toLowerCase()}
      </Text>
    </View>
  );
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function StatBlock({ stats }: { stats: { value: string; label: string }[] }) {
  const tone = useTone();
  const m = useMessages();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xl }}>
      {stats.map((s) => (
        <View key={s.label} style={{ gap: 2, minWidth: 160, flex: 1 }}>
          <Text style={{ color: Colors.orange, fontFamily: Fonts.display, fontSize: 52, lineHeight: 56 }}>{s.value}</Text>
          <Text style={{ color: tone === 'light' ? Colors.inkSecondary : Colors.textSecondary, fontFamily: Fonts.body, fontSize: 16 }}>
            {capitalize(m(s.label))}
          </Text>
        </View>
      ))}
    </View>
  );
}
