import { usePathname } from 'expo-router';
import { useGT } from 'gt-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { firstPaint, type InteractionState } from '@/components/ui';
import { Site } from '@/constants/site';
import { Colors, Fonts } from '@/constants/theme';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

function OverlayButton({ label, accessibilityLabel, onPress }: { label: string; accessibilityLabel: string; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      aria-label={accessibilityLabel}
      style={(state: InteractionState) => [
        {
          backgroundColor: state.hovered || state.pressed ? '#000000CC' : '#00000099',
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 4,
        },
        state.focused && { outlineColor: Colors.orange, outlineStyle: 'solid', outlineWidth: 3, outlineOffset: 2 },
      ]}>
      <Text style={{ color: Colors.white, fontFamily: Fonts.bodyMedium, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

/**
 * Web-optimized HeroVideo:
 * - Emits a real SSR <img> poster (eager + fetchPriority="high") for instant LCP.
 * - Uses native <video preload="none"> (no expo-video in web bundle) and defers
 *   attaching the video src until after load/idle so the MP4 never competes with
 *   first-load JS, fonts, or LCP.
 * - Starts with sound where the browser allows it. Most block sound until the visitor
 *   interacts, so there it starts muted and the first tap, click or key turns it on.
 * - Uses native playing/pause/volumechange events (0 Hz steady-state re-renders).
 */
export function HeroVideo({ edge = 'none' }: { edge?: 'none' | 'right' | 'both' }) {
  const pathname = usePathname();
  const gt = useGT();
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<View>(null);
  const srcAttached = useRef(false);
  /** Set once the visitor uses the sound or play button: from then on their choice stands. */
  const soundChosen = useRef(false);
  const [started, setStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  const attachAndPlay = useCallback((withSound: boolean) => {
    const el = videoRef.current;
    if (!el) return;
    if (!srcAttached.current) {
      srcAttached.current = true;
      el.src = Site.heroVideoPath;
      el.load();
    }
    el.muted = !withSound;
    el.volume = 0.8;
    setMuted(!withSound);
    el.play()?.catch((error: unknown) => {
      // Sound was blocked: keep the picture going without it.
      if (!withSound || (error as DOMException)?.name !== 'NotAllowedError') return;
      el.muted = true;
      setMuted(true);
      el.play()?.catch(() => {});
    });
  }, []);

  // Defer background video fetch until the page has finished loading & settled,
  // so it never competes with LCP or hydration on first load.
  useEffect(() => {
    if (pathname !== '/' || prefersReducedMotion()) return;
    let cancelled = false;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const startDeferred = () => {
      if (cancelled || srcAttached.current) return;
      if (document.visibilityState !== 'visible') return;
      const run = () => {
        if (!cancelled && !srcAttached.current && document.visibilityState === 'visible') {
          attachAndPlay(true);
        }
      };
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(run, { timeout: 1200 });
      } else {
        timerId = setTimeout(run, 250);
      }
    };

    if (document.readyState === 'complete') {
      startDeferred();
    } else {
      window.addEventListener('load', startDeferred, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('load', startDeferred);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) clearTimeout(timerId);
    };
  }, [pathname, attachAndPlay]);

  // Where the browser blocked sound, turn it on at the visitor's first interaction.
  useEffect(() => {
    if (pathname !== '/') return;
    const events = ['click', 'touchend', 'keydown'] as const;
    const stop = () => events.forEach((name) => document.removeEventListener(name, unmute, true));
    const unmute = (event: Event) => {
      if (soundChosen.current) return stop();
      const el = videoRef.current;
      if (!el || el.paused) return;
      if (!el.muted) return stop();
      // The end of a scroll does not count as an interaction, and unmuting then would pause the video.
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      const target = event.target instanceof Element ? event.target : null;
      // The video's own buttons set the sound themselves, and links lead away from it.
      if (target?.closest('a, [role="link"]') || (controlsRef.current as unknown as HTMLElement | null)?.contains(target)) return;
      const { top, bottom } = el.getBoundingClientRect();
      if (bottom <= 0 || top >= window.innerHeight) return;
      attachAndPlay(true);
    };
    events.forEach((name) => document.addEventListener(name, unmute, true));
    return stop;
  }, [pathname, attachAndPlay]);

  // Pause when navigating away or switching tabs.
  useEffect(() => {
    const pause = () => videoRef.current?.pause();
    if (pathname !== '/') pause();
    const onVis = () => {
      if (document.visibilityState !== 'visible') pause();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      pause();
    };
  }, [pathname]);

  const leftRadius = edge === 'both' ? 0 : 4;
  const rightRadius = edge === 'none' ? 4 : 0;

  return (
    <View
      {...firstPaint('hero-frame')}
      style={{
        width: '100%',
        aspectRatio: 3 / 2,
        backgroundColor: '#000',
        borderTopLeftRadius: leftRadius,
        borderBottomLeftRadius: leftRadius,
        borderTopRightRadius: rightRadius,
        borderBottomRightRadius: rightRadius,
        overflow: 'hidden',
      }}>
      <div style={{ position: 'absolute', inset: 0, transform: 'scale(1.02)' }}>
        <video
          ref={videoRef}
          playsInline
          muted
          loop
          preload="none"
          onPlaying={() => {
            setStarted(true);
            setIsPlaying(true);
          }}
          onPause={() => setIsPlaying(false)}
          onVolumeChange={() => {
            if (videoRef.current) setMuted(videoRef.current.muted);
          }}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        {!started ? (
          <img
            src="/images/hero-poster.webp"
            srcSet="/images/hero-poster-mobile.webp 768w, /images/hero-poster.webp 1280w"
            sizes="(min-width: 820px) 783px, 100vw"
            width={1280}
            height={854}
            alt={gt("The Dynamic Roofing crew in front of a client's home")}
            loading="eager"
            decoding="async"
            {...({ fetchPriority: 'high' } as object)}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : null}
      </div>

      <View ref={controlsRef} style={{ position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', gap: 8 }}>
        <OverlayButton
          label={isPlaying ? gt('Pause') : gt('Play')}
          accessibilityLabel={isPlaying ? gt('Pause video') : gt('Play video')}
          onPress={() => {
            const el = videoRef.current;
            if (!el) return;
            soundChosen.current = true;
            if (isPlaying) {
              el.pause();
              return;
            }
            // Pressing Play is a deliberate choice to watch, so play with sound.
            attachAndPlay(true);
          }}
        />
        <OverlayButton
          label={muted ? gt('Sound on') : gt('Sound off')}
          accessibilityLabel={muted ? gt('Turn sound on') : gt('Turn sound off')}
          onPress={() => {
            const el = videoRef.current;
            if (!el) return;
            soundChosen.current = true;
            if (!srcAttached.current) {
              attachAndPlay(true);
              return;
            }
            const nextMuted = !muted;
            el.muted = nextMuted;
            setMuted(nextMuted);
            if (!nextMuted && !isPlaying) {
              const p = el.play();
              if (p && typeof p.catch === 'function') p.catch(() => {});
            }
          }}
        />
      </View>
    </View>
  );
}
