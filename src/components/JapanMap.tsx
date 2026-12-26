import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { geoGraticule, geoMercator, geoPath, type GeoProjection } from 'd3-geo';
import { select } from 'd3-selection';
import 'd3-transition';
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { ChevronDown, Minus, Plus, RotateCcw } from 'lucide-react';
import type { MultiPoint } from 'geojson';
import {
  MAIN_MAP_BOUNDS,
  getPrefectureLabels,
  loadJapanGeo,
  type JapanGeo,
  type PrefectureCollection,
  type PrefectureLabel,
} from '../lib/geo';
import type { PlaceCategory, PlaceView, RegionId } from '../data/types';
import { PLACE_CATEGORIES, REGIONS } from '../data/types';
import { useMediaQuery } from '../lib/useMediaQuery';
import { MarkerGlyph } from './MarkerGlyph';

const MIN_ZOOM = 1;
const MAX_ZOOM = 20;
// 用 MultiPoint 而不是 Polygon 作为 fitExtent 的参照物：只取四个角的平面投影范围，
// 不涉及球面多边形的绕向问题。
const BASE_FIT_GEOMETRY: MultiPoint = {
  type: 'MultiPoint',
  coordinates: [
    [MAIN_MAP_BOUNDS.west, MAIN_MAP_BOUNDS.south],
    [MAIN_MAP_BOUNDS.east, MAIN_MAP_BOUNDS.south],
    [MAIN_MAP_BOUNDS.east, MAIN_MAP_BOUNDS.north],
    [MAIN_MAP_BOUNDS.west, MAIN_MAP_BOUNDS.north],
  ],
};

interface JapanMapProps {
  places: PlaceView[];
  selectedId: string | null;
  onSelect: (locationId: string) => void;
  emptyMessage?: string;
  /** 右侧详情抽屉打开时，地图中心需要向左让出的像素（通常为负的抽屉宽度的一半）。 */
  focusOffsetX?: number;
}

export interface JapanMapHandle {
  focusLocation: (
    location: PlaceView['location'],
    options?: { zoom?: number; animate?: boolean; offsetX?: number },
  ) => void;
  resetView: (animate?: boolean) => void;
}

const CITY_LABELS: Array<{ name: string; lng: number; lat: number; minZoom: number }> = [
  { name: '札幌', lng: 141.3544, lat: 43.0618, minZoom: 4.5 },
  { name: '仙台', lng: 140.8694, lat: 38.2682, minZoom: 5.4 },
  { name: '新潟', lng: 139.0364, lat: 37.9162, minZoom: 5.4 },
  { name: '东京', lng: 139.7671, lat: 35.6812, minZoom: 4.6 },
  { name: '名古屋', lng: 136.9066, lat: 35.1815, minZoom: 5.0 },
  { name: '京都', lng: 135.7681, lat: 35.0116, minZoom: 5.0 },
  { name: '大阪', lng: 135.5023, lat: 34.6937, minZoom: 5.0 },
  { name: '广岛', lng: 132.4553, lat: 34.3853, minZoom: 5.0 },
  { name: '福冈', lng: 130.4017, lat: 33.5904, minZoom: 5.0 },
  { name: '松山', lng: 132.7657, lat: 33.8400, minZoom: 5.4 },
];

const SEA_LABELS: Array<{ text: string; en: string; lng: number; lat: number; rotate: number }> = [
  { text: '日 本 海', en: 'SEA OF JAPAN', lng: 135.15, lat: 39.25, rotate: -23 },
  { text: '太 平 洋', en: 'PACIFIC OCEAN', lng: 143.15, lat: 33.25, rotate: 0 },
];

interface MapPoint {
  place: PlaceView;
  x: number;
  y: number;
}

interface ClusterGroup {
  key: string;
  x: number;
  y: number;
  points: MapPoint[];
  isSelected: boolean;
  regionLabel: string | null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildProjection(geo: JapanGeo, width: number, height: number): GeoProjection {
  const compact = width < 560;
  const padX = compact ? 16 : 28;
  const padTop = compact ? 52 : 54;
  const padBottom = compact ? 30 : 34;
  return geoMercator().fitExtent(
    [
      [padX, padTop],
      [width - padX, height - padBottom],
    ],
    BASE_FIT_GEOMETRY,
  );
}

function getDominantRegionLabel(points: MapPoint[]): string {
  const counts = new Map<RegionId, number>();
  for (const point of points) {
    const region = point.place.location.region;
    counts.set(region, (counts.get(region) ?? 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (sorted.length === 0) return '';
  const [topRegion, topCount] = sorted[0];
  const name = REGIONS[topRegion].name;
  if (topCount === points.length) return name;
  if (topCount / points.length >= 0.6) return `${name}周边`;
  return '多地';
}

/** 屏幕像素距离聚类：把离得近的地点合成一个可点击的数字圆点，放大后自然拆开。 */
function clusterPoints(
  points: MapPoint[],
  view: ZoomTransform,
  width: number,
  height: number,
  selectedId: string | null,
): ClusterGroup[] {
  const threshold = width < 520 ? 29 : 37;
  const groups: Array<ClusterGroup & { sumX: number; sumY: number }> = [];
  const margin = 28;

  for (const point of points) {
    const sx = point.x * view.k + view.x;
    const sy = point.y * view.k + view.y;
    if (sx < -margin || sx > width + margin || sy < -margin || sy > height + margin) continue;
    const selected = point.place.location.id === selectedId;
    if (selected) {
      groups.push({
        key: `selected-${point.place.location.id}`,
        x: sx,
        y: sy,
        points: [point],
        isSelected: true,
        regionLabel: null,
        sumX: sx,
        sumY: sy,
      });
      continue;
    }

    let nearest = -1;
    let nearestDistance = threshold;
    for (let index = 0; index < groups.length; index += 1) {
      const candidate = groups[index];
      if (candidate.isSelected) continue;
      const distance = Math.hypot(candidate.x - sx, candidate.y - sy);
      if (distance < nearestDistance) {
        nearest = index;
        nearestDistance = distance;
      }
    }

    if (nearest === -1) {
      groups.push({
        key: point.place.location.id,
        x: sx,
        y: sy,
        points: [point],
        isSelected: false,
        regionLabel: null,
        sumX: sx,
        sumY: sy,
      });
    } else {
      const group = groups[nearest];
      group.points.push(point);
      group.sumX += sx;
      group.sumY += sy;
      group.x = group.sumX / group.points.length;
      group.y = group.sumY / group.points.length;
    }
  }

  return groups.map((group) => ({
    key: group.key,
    x: group.x,
    y: group.y,
    points: group.points,
    isSelected: group.isSelected,
    regionLabel: group.points.length >= 2 ? getDominantRegionLabel(group.points) : null,
  }));
}

function estimatePillWidth(label: string): number {
  let units = 0;
  for (const character of Array.from(label)) {
    units += character.charCodeAt(0) < 128 ? 0.58 : 1;
  }
  return Math.ceil(units * 12.8 + 24);
}

function getClusterRadius(count: number): number {
  return Math.min(26, 18 + Math.round(Math.sqrt(count) * 1.25));
}

function OkinawaInset({ geo }: { geo: JapanGeo }) {
  const shapes = useMemo(() => {
    const bounds = { west: 127.55, south: 26.03, east: 128.4, north: 26.95 };
    const kept = geo.okinawa.features.map((feature) => {
      const polygons = feature.geometry.coordinates.filter((polygon) =>
        polygon[0]?.some(([lng, lat]) => lng >= bounds.west && lng <= bounds.east && lat >= bounds.south && lat <= bounds.north),
      );
      return { ...feature, geometry: { type: 'MultiPolygon' as const, coordinates: polygons } };
    });
    const collection: PrefectureCollection = { type: 'FeatureCollection', features: kept };
    const boundsGeometry: MultiPoint = {
      type: 'MultiPoint',
      coordinates: [
        [bounds.west, bounds.south],
        [bounds.east, bounds.south],
        [bounds.east, bounds.north],
        [bounds.west, bounds.north],
      ],
    };
    const projection = geoMercator().fitExtent(
      [
        [10, 8],
        [128, 72],
      ],
      boundsGeometry,
    );
    const path = geoPath(projection);
    return kept.map((feature) => ({ key: feature.id ?? feature.properties.name, d: path(feature) ?? '' }));
  }, [geo]);

  return (
    <div className="map-inset" aria-label="冲绳县附图">
      <svg viewBox="0 0 140 84" aria-hidden="true">
        <title>冲绳县附图</title>
        {shapes.map((shape) => (
          <path key={shape.key} d={shape.d} className="map-inset__land" />
        ))}
      </svg>
      <div className="map-inset__caption">
        <strong>冲绳</strong>
        <span>OKINAWA · 附图</span>
      </div>
    </div>
  );
}

export const JapanMap = forwardRef<JapanMapHandle, JapanMapProps>(function JapanMap(
  { places, selectedId, onSelect, emptyMessage, focusOffsetX = 0 },
  ref,
) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const viewRef = useRef<ZoomTransform>(zoomIdentity);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<ZoomTransform>(zoomIdentity);
  const [geo, setGeo] = useState<JapanGeo | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [hoveredPrefecture, setHoveredPrefecture] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);
  const compactLegend = useMediaQuery('(max-width: 1100px)');

  // ── 尺寸监听 ───────────────────────────────────────────────
  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const nextWidth = Math.round(rect.width);
      const nextHeight = Math.round(rect.height);
      if (nextWidth < 1 || nextHeight < 1) return;
      setSize((previous) =>
        previous.width === nextWidth && previous.height === nextHeight
          ? previous
          : { width: nextWidth, height: nextHeight },
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // ── 底图数据 ───────────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    setGeoError(null);
    loadJapanGeo()
      .then((data) => {
        if (alive) setGeo(data);
      })
      .catch((error: unknown) => {
        if (alive) setGeoError(error instanceof Error ? error.message : '地图边界文件加载失败');
      });
    return () => {
      alive = false;
    };
  }, [loadAttempt]);

  const projection = useMemo(() => {
    if (!geo || size.width === 0 || size.height === 0) return null;
    return buildProjection(geo, size.width, size.height);
  }, [geo, size.width, size.height]);

  const shapes = useMemo(() => {
    if (!geo || !projection) return null;
    const path = geoPath(projection);
    const graticule = geoGraticule()
      .extent([
        [127.4, 29.2],
        [147.5, 47.2],
      ])
      .step([2, 2]);
    return {
      prefectures: geo.mainland.features.map((feature) => ({
        code: feature.properties.code,
        d: path(feature) ?? '',
      })),
      graticule: path(graticule()) ?? '',
      labels: getPrefectureLabels(geo.mainland),
    };
  }, [geo, projection]);

  const basePoints = useMemo<MapPoint[]>(() => {
    if (!projection) return [];
    const result: MapPoint[] = [];
    for (const place of places) {
      const point = projection([place.location.lng, place.location.lat]);
      if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) continue;
      result.push({ place, x: point[0], y: point[1] });
    }
    return result;
  }, [places, projection]);

  const clusters = useMemo(
    () => (size.width > 0 && size.height > 0 ? clusterPoints(basePoints, view, size.width, size.height, selectedId) : []),
    [basePoints, view, size.width, size.height, selectedId],
  );

  const renderedClusters = useMemo(() => {
    const selectedGroup = clusters.find((group) => group.isSelected);
    let arranged = clusters;

    if (selectedGroup) {
      // 选中一枚图钉后，紧贴它的小聚合圆点会被它盖住。把距离过近的聚合点
      // 排到图钉下方，留出清楚的视觉层次；点击聚合点仍然放缩到真实成员位置。
      const nearby = clusters.filter((group) => {
        if (group.isSelected) return false;
        const radius = group.points.length > 1 ? getClusterRadius(group.points.length) : 10;
        return Math.hypot(group.x - selectedGroup.x, group.y - selectedGroup.y) < radius + 19;
      });
      if (nearby.length > 0) {
        const maxRadius = Math.max(
          ...nearby.map((group) => (group.points.length > 1 ? getClusterRadius(group.points.length) : 10)),
        );
        const spacing = maxRadius * 2 + 14;
        const rowY = selectedGroup.y + maxRadius + 25;
        arranged = clusters.map((group) => {
          const index = nearby.indexOf(group);
          if (index === -1) return group;
          return {
            ...group,
            x: selectedGroup.x + (index - (nearby.length - 1) / 2) * spacing,
            y: rowY,
          };
        });
      }
    }

    return [...arranged].sort((a, b) => {
      if (a.isSelected !== b.isSelected) return Number(a.isSelected) - Number(b.isSelected);
      return b.points.length - a.points.length;
    });
  }, [clusters]);

  const activePrefecture =
    places.find((place) => place.location.id === selectedId)?.location.prefectureCode ?? null;

  const categoryCounts = useMemo(() => {
    const counts: Record<PlaceCategory, number> = { real: 0, prototype: 0, fiction: 0, gone: 0 };
    for (const place of places) counts[place.location.category] += 1;
    return counts;
  }, [places]);

  // 地图上的颜色会随筛选结果变化：
  // 只剩一部作品时使用该作品的主色；多部同时选中时使用中性墨色/混色。
  const visibleWorks = useMemo(() => {
    const map = new Map<string, PlaceView['appearances'][number]['work']>();
    for (const place of places) {
      for (const appearance of place.appearances) map.set(appearance.work.id, appearance.work);
    }
    return [...map.values()];
  }, [places]);

  const mapPalette = {
    '--legend-color': visibleWorks.length === 1 ? visibleWorks[0].color : '#33443f',
    '--cluster-color': visibleWorks.length === 1 ? visibleWorks[0].color : '#203d38',
  } as CSSProperties;

  // ── 缩放行为 ───────────────────────────────────────────────
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || size.width === 0 || size.height === 0) return;
    const selection = select(svg);
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([MIN_ZOOM, MAX_ZOOM])
      .extent([
        [0, 0],
        [size.width, size.height],
      ])
      .translateExtent([
        [0, 0],
        [size.width, size.height],
      ])
      .clickDistance(6)
      .on('zoom', (event: D3ZoomEvent<SVGSVGElement, unknown>) => {
        const next = event.transform;
        viewRef.current = next;
        setView(next);
      });

    zoomRef.current = behavior;
    selection.call(behavior);
    selection.interrupt();
    selection.call(behavior.transform, zoomIdentity);
    viewRef.current = zoomIdentity;
    setView(zoomIdentity);

    return () => {
      selection.on('.zoom', null);
      selection.interrupt();
      zoomRef.current = null;
    };
  }, [size.width, size.height]);

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const animateTo = useCallback((target: ZoomTransform, duration: number) => {
    const svg = svgRef.current;
    const behavior = zoomRef.current;
    if (!svg || !behavior) return;
    const selection = select(svg);
    selection.interrupt();
    if (duration <= 0 || prefersReducedMotion()) {
      selection.call(behavior.transform, target);
    } else {
      selection.transition().duration(duration).call(behavior.transform, target);
    }
  }, []);

  const focusLocation = useCallback<JapanMapHandle['focusLocation']>(
    (location, options) => {
      if (!projection) return;
      const point = projection([location.lng, location.lat]);
      if (!point) return;
      const targetZoom = clamp(options?.zoom ?? location.focusZoom, MIN_ZOOM, MAX_ZOOM);
      const rawX = size.width / 2 + (options?.offsetX ?? 0) - point[0] * targetZoom;
      const rawY = size.height / 2 - point[1] * targetZoom;
      const target = zoomIdentity
        .translate(
          clamp(rawX, size.width * (1 - targetZoom), 0),
          clamp(rawY, size.height * (1 - targetZoom), 0),
        )
        .scale(targetZoom);
      animateTo(target, options?.animate === false ? 0 : 760);
    },
    [projection, size.width, size.height, animateTo],
  );

  const resetView = useCallback(
    (animate = true) => {
      animateTo(zoomIdentity, animate ? 620 : 0);
    },
    [animateTo],
  );

  useImperativeHandle(ref, () => ({ focusLocation, resetView }), [focusLocation, resetView]);

  // 首次进入带 place 参数的链接、或容器尺寸改变后，重新把选中地点放回视野中心。
  useEffect(() => {
    if (!projection || !selectedId) return;
    const selected = places.find((place) => place.location.id === selectedId);
    if (selected) focusLocation(selected.location, { animate: false, offsetX: focusOffsetX });
    // 只希望随地图 / 容器尺寸变化重跑；选中变化由 App 主动调用 focusLocation。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, geo]);

  const zoomBy = (factor: number) => {
    const svg = svgRef.current;
    const behavior = zoomRef.current;
    if (!svg || !behavior) return;
    const selection = select(svg);
    selection.interrupt();
    if (prefersReducedMotion()) {
      selection.call(behavior.scaleBy, factor);
    } else {
      selection.transition().duration(260).call(behavior.scaleBy, factor);
    }
  };

  const handleClusterClick = (group: ClusterGroup) => {
    const xs = group.points.map((point) => point.x);
    const ys = group.points.map((point) => point.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const fitK = Math.min(
      (size.width - 150) / Math.max(maxX - minX, 12),
      (size.height - 170) / Math.max(maxY - minY, 12),
    );
    const current = viewRef.current.k;
    const targetK = clamp(
      fitK * 0.92,
      Math.min(current * 1.35, MAX_ZOOM),
      Math.min(current * 3.2, 17),
    );
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const target = zoomIdentity
      .translate(
        clamp(size.width / 2 - centerX * targetK, size.width * (1 - targetK), 0),
        clamp(size.height / 2 - centerY * targetK, size.height * (1 - targetK), 0),
      )
      .scale(targetK);
    animateTo(target, 680);
  };

  const handleMarkerKeyDown = (event: KeyboardEvent<SVGGElement>, locationId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(locationId);
    }
  };

  const handleClusterKeyDown = (event: KeyboardEvent<SVGGElement>, group: ClusterGroup) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClusterClick(group);
    }
  };

  const stopPointerBubble = (event: ReactMouseEvent | ReactTouchEvent) => {
    event.stopPropagation();
  };

  const showPrefectureLabels = view.k >= 2.75;
  const showCityLabels = view.k >= 4.6;

  const projectedLabel = (lng: number, lat: number) => {
    if (!projection) return null;
    const point = projection([lng, lat]);
    if (!point) return null;
    return [point[0] * view.k + view.x, point[1] * view.k + view.y] as const;
  };

  return (
    <div className="map-panel" ref={wrapRef} style={mapPalette} role="region" aria-label="全日本故事地图">
      {!geo ? (
        <div className="map-loading" role="status">
          {geoError ? (
            <>
              <p className="map-loading__title">地图没能展开</p>
              <p className="map-loading__text">{geoError}</p>
              <button type="button" className="map-loading__retry" onClick={() => setLoadAttempt((n) => n + 1)}>
                重新加载
              </button>
            </>
          ) : (
            <>
              <span className="map-loading__sun" aria-hidden="true" />
              <p className="map-loading__title">正在展开日本地图</p>
              <p className="map-loading__text">47 个都道府县 · 经纬线正在就位</p>
            </>
          )}
        </div>
      ) : null}

      <svg
        ref={svgRef}
        className="japan-map"
        width={size.width || undefined}
        height={size.height || undefined}
        role="group"
        aria-label={`互动地图，当前有 ${places.length} 个地点`}
      >
        {shapes && projection ? (
          <>
            <g
              className="map-viewport"
              transform={`translate(${view.x},${view.y}) scale(${view.k})`}
            >
              <path d={shapes.graticule} className="map-graticule" aria-hidden="true" />
              <g className="map-prefectures">
                {shapes.prefectures.map((prefecture) => (
                  <path
                    key={prefecture.code}
                    d={prefecture.d}
                    className={`map-prefecture${activePrefecture === prefecture.code ? ' is-active' : ''}${
                      hoveredPrefecture === prefecture.code ? ' is-hovered' : ''
                    }`}
                    onPointerEnter={() => setHoveredPrefecture(prefecture.code)}
                    onPointerLeave={() => setHoveredPrefecture((current) => (current === prefecture.code ? null : current))}
                  />
                ))}
              </g>
            </g>

            {showPrefectureLabels ? (
              <g className="map-prefecture-labels" aria-hidden="true">
                {(shapes.labels as PrefectureLabel[]).map((label) => {
                  const point = projectedLabel(label.lng, label.lat);
                  if (!point) return null;
                  if (point[0] < -16 || point[0] > size.width + 16 || point[1] < -12 || point[1] > size.height + 18) return null;
                  return (
                    <text
                      key={label.code}
                      className={`map-prefecture-label${activePrefecture === label.code ? ' is-active' : ''}`}
                      x={point[0]}
                      y={point[1]}
                      textAnchor="middle"
                    >
                      {label.name}
                    </text>
                  );
                })}
              </g>
            ) : null}

            {view.k < 2.8 ? (
              <g className="map-sea-labels" aria-hidden="true">
                {SEA_LABELS.map((label) => {
                  const point = projectedLabel(label.lng, label.lat);
                  if (!point) return null;
                  return (
                    <g
                      key={label.en}
                      transform={`translate(${point[0]},${point[1]}) rotate(${label.rotate})`}
                      className="map-sea-label"
                    >
                      <text textAnchor="middle" className="map-sea-label__jp">
                        {label.text}
                      </text>
                      <text textAnchor="middle" y="14" className="map-sea-label__en">
                        {label.en}
                      </text>
                    </g>
                  );
                })}
              </g>
            ) : null}

            {showCityLabels ? (
              <g className="map-city-labels" aria-hidden="true">
                {CITY_LABELS.filter((city) => view.k >= city.minZoom).map((city) => {
                  const point = projectedLabel(city.lng, city.lat);
                  if (!point) return null;
                  if (point[0] < -30 || point[0] > size.width + 30 || point[1] < -14 || point[1] > size.height + 20) return null;
                  return (
                    <g key={city.name} transform={`translate(${point[0]},${point[1]})`} className="map-city-label">
                      <circle r="2" />
                      <text x="6" y="3.5">
                        {city.name}
                      </text>
                    </g>
                  );
                })}
              </g>
            ) : null}

            <g className="map-nodes">
              {renderedClusters.map((group) => {
                if (group.points.length === 1) {
                  const point = group.points[0];
                  const location = point.place.location;
                  const selected = location.id === selectedId;
                  const label = location.name;
                  const pillWidth = Math.min(estimatePillWidth(label), Math.max(120, size.width - 24));
                  let pillX = group.x + 17;
                  if (pillX + pillWidth > size.width - 12) pillX = group.x - 17 - pillWidth;
                  pillX = clamp(pillX, 12, Math.max(12, size.width - 12 - pillWidth));
                  const pillY = group.y < 68 ? 15 : -33;
                  const countLabel = point.place.appearances.length > 1 ? `，${point.place.appearances.length} 段故事` : '';
                  const workColors = [...new Set(point.place.appearances.map((appearance) => appearance.work.color))];
                  const markerColor =
                    workColors.length === 1
                      ? workColors[0]
                      : workColors.length === 2
                        ? `color-mix(in srgb, ${workColors[0]} 50%, ${workColors[1]} 50%)`
                        : '#33443f';
                  return (
                    <g
                      key={`marker-${location.id}`}
                      className={`map-node map-marker map-marker--${location.category}${selected ? ' is-selected' : ''}`}
                      transform={`translate(${group.x},${group.y})`}
                      style={{ '--marker-color': markerColor } as CSSProperties}
                      role="button"
                      tabIndex={0}
                      aria-label={`${label}，${PLACE_CATEGORIES[location.category].name}${countLabel}`}
                      aria-pressed={selected}
                      onClick={() => onSelect(location.id)}
                      onKeyDown={(event) => handleMarkerKeyDown(event, location.id)}
                      onMouseDown={stopPointerBubble}
                      onTouchStart={stopPointerBubble}
                    >
                      <title>{label}</title>
                      <circle className="marker__hit" r="15" />
                      {selected ? (
                        <>
                          <circle className="marker__halo" r="18" />
                          <circle className="marker__halo marker__halo--delay" r="18" />
                        </>
                      ) : null}
                      <circle className="marker__focus" r="14" />
                      <circle className="marker__shadow" cy="1.7" r="9.6" />
                      <circle className="marker__ring" r="8.5" />
                      {location.category === 'real' ? <circle className="marker__dot" r="2.3" /> : null}
                      {location.category === 'prototype' ? <circle className="marker__dot" r="3.1" /> : null}
                      {location.category === 'fiction' ? <circle className="marker__dot marker__dot--small" r="1.9" /> : null}
                      {location.category === 'gone' ? <path className="marker__slash" d="M -4.2 4.2 L 4.2 -4.2" /> : null}
                      <g
                        className="marker-pill"
                        transform={`translate(${pillX - group.x},${pillY})`}
                        aria-hidden="true"
                      >
                        <rect width={pillWidth} height="28" rx="14" />
                        <text x={pillWidth / 2} y="18.2" textAnchor="middle">
                          {label}
                        </text>
                      </g>
                    </g>
                  );
                }

                const count = group.points.length;
                const radius = getClusterRadius(count);
                const names = group.points.map((point) => point.place.location.name);
                const shortNames = names.slice(0, 3).join('、');
                const regionLabel = group.regionLabel;
                const showClusterLabel = view.k < 4.6 && count >= 5 && regionLabel;
                return (
                  <g
                    key={`cluster-${group.key}`}
                    className="map-node map-cluster"
                    transform={`translate(${group.x},${group.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${count} 个地点聚在一起：${shortNames}${count > 3 ? ' 等' : ''}。按回车或点击放大。`}
                    onClick={() => handleClusterClick(group)}
                    onKeyDown={(event) => handleClusterKeyDown(event, group)}
                    onMouseDown={stopPointerBubble}
                    onTouchStart={stopPointerBubble}
                  >
                    <title>{names.join('、')}</title>
                    <circle className="cluster__focus" r={radius + 5} />
                    <circle className="cluster__shadow" r={radius} cy="2.2" />
                    <circle className="cluster__body" r={radius} />
                    <text className="cluster__count" textAnchor="middle" y="5.2">
                      {count}
                    </text>
                    {showClusterLabel ? (
                      <text className="cluster__label" textAnchor="middle" y={radius + 19}>
                        {regionLabel} · {count}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </g>
          </>
        ) : null}
      </svg>

      <div className="map-hud map-hud--top-left">
        <p className="map-kicker">JAPAN · 47 PREFECTURES</p>
        <h2 className="map-heading">全日本巡礼地图</h2>
        <p className="map-count" aria-live="polite">
          <span className="map-count__dot" aria-hidden="true" />
          显示 <strong>{places.length}</strong> 个地点
          <span className="map-count__works">· {visibleWorks.length} 部作品</span>
          <span className="map-count__sep" aria-hidden="true" />
          <span className="map-count__hint">点击图钉或数字查看</span>
        </p>
        {visibleWorks.length > 0 ? (
          <div className="map-work-key" aria-label="当前选中的作品">
            {visibleWorks.map((work) => (
              <span key={work.id} className="map-work-key__item">
                <i style={{ backgroundColor: work.color }} aria-hidden="true" />
                {work.title}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {places.length === 0 && geo ? (
        <div className="map-empty" role="status">
          <span className="map-empty__seal" aria-hidden="true">空</span>
          <p>{emptyMessage ?? '当前筛选下没有可显示的地点'}</p>
        </div>
      ) : null}

      <div className="map-controls" role="group" aria-label="地图缩放">
        <button
          type="button"
          className="map-control"
          aria-label="放大地图"
          title="放大"
          disabled={view.k >= MAX_ZOOM - 0.01}
          onClick={() => zoomBy(1.5)}
        >
          <Plus size={19} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="map-control"
          aria-label="缩小地图"
          title="缩小"
          disabled={view.k <= MIN_ZOOM + 0.01}
          onClick={() => zoomBy(1 / 1.5)}
        >
          <Minus size={19} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <span className="map-controls__rule" aria-hidden="true" />
        <button
          type="button"
          className="map-control"
          aria-label="回到全日本视图"
          title="回到全日本"
          onClick={() => resetView()}
        >
          <RotateCcw size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      {geo ? <OkinawaInset geo={geo} /> : null}

      <div className="map-meta" aria-hidden="true">
        <span>BASEMAP · MLIT / CC BY 4.0</span>
        <span>图钉为故事坐标，非导航建议</span>
      </div>

      <div className={`map-legend${legendOpen ? ' is-open' : ''}`}>
        <button
          type="button"
          className="map-legend__toggle"
          aria-expanded={compactLegend ? legendOpen : true}
          onClick={() => {
            if (compactLegend) setLegendOpen((open) => !open);
          }}
        >
          <span>图钉图例</span>
          {compactLegend ? <ChevronDown size={15} aria-hidden="true" /> : null}
        </button>
        <ul className="map-legend__list">
          {(Object.keys(PLACE_CATEGORIES) as PlaceCategory[]).map((category) => (
            <li key={category}>
              <MarkerGlyph category={category} />
              <span>{PLACE_CATEGORIES[category].name}</span>
              <em>{categoryCounts[category]}</em>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
});
