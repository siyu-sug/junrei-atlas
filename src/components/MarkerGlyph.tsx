import type { PlaceCategory } from '../data/types';

/** 与地图图钉共享视觉语言的小图标，用于图例和「关于」弹层。 */
export function MarkerGlyph({ category, size = 24 }: { category: PlaceCategory; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`legend-glyph legend-glyph--${category}`}
    >
      <circle cx="12" cy="12" r="8" className="legend-glyph__ring" />
      {category === 'real' ? <circle cx="12" cy="12" r="2.5" className="legend-glyph__dot" /> : null}
      {category === 'prototype' ? <circle cx="12" cy="12" r="3" className="legend-glyph__dot" /> : null}
      {category === 'fiction' ? <circle cx="12" cy="12" r="1.9" className="legend-glyph__dot" /> : null}
      {category === 'gone' ? <path d="M 8.4 15.6 L 15.6 8.4" className="legend-glyph__slash" /> : null}
    </svg>
  );
}
