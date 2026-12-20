import { useWindowDimensions } from 'react-native';

/** Okuma/form ekranlarında içeriğin en fazla genişliği (tablette ortalanır). */
export const CONTENT_MAX = 720;
/** Kutucuk ızgaralarının en fazla genişliği. */
export const GRID_MAX = 1080;

/**
 * Ekran sınıfı: telefon (dar), tablet dikey (wide), tablet yatay (side: sekmeler
 * yan menüye geçer). Izgaralar genişliğe göre 2-4 sütun olur.
 */
export function layoutFor(width: number, height: number) {
  const tablet = Math.min(width, height) >= 600;
  const wide = width >= 700;
  const side = width >= 900;
  const cols = width >= 1000 ? 4 : wide ? 3 : 2;
  return { width, height, tablet, wide, side, cols };
}

export function useLayout() {
  const { width, height } = useWindowDimensions();
  return layoutFor(width, height);
}

/** Izgara hücresi genişliği: cols sütunda bir hücre. */
export const cellWidth = (cols: number) => `${100 / cols}%` as `${number}%`;
