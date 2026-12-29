import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

/**
 * Embeds a GAF web widget on web via iframe.
 * Defers booting off-screen widgets until scrolled within 300px so /shingles
 * doesn't eagerly download two separate ~1 MB Bubble.io apps on first paint.
 */
export function GafWidget({ url, title, defer = false }: { url: string; title: string; defer?: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(!defer);

  useEffect(() => {
    if (active) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setActive(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setActive(true);
          io.disconnect();
        }
      },
      { rootMargin: '300px 0px' }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [active]);

  return (
    <View style={{ borderRadius: 8, overflow: 'hidden', backgroundColor: Colors.white }}>
      <div ref={hostRef} style={{ width: '100%', minHeight: 1000 }}>
        {active ? (
          <iframe src={url} title={title} loading="lazy" style={{ width: '100%', height: 1000, border: 'none', display: 'block' }} />
        ) : (
          <View style={{ height: 1000, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface }}>
            <Text style={{ fontFamily: Fonts.body, fontSize: 16, color: Colors.granule }}>Loading {title}…</Text>
          </View>
        )}
      </div>
    </View>
  );
}
