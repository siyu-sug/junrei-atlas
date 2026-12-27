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
  loadJapanMunicipalities,
  type JapanGeo,
  type MunicipalityCollection,
  type MunicipalityFeature,
  type PrefectureCollection,
  type PrefectureLabel,
} from '../lib/geo';
import type { PlaceCategory, PlaceView } from '../data/types';
import { PLACE_CATEGORIES } from '../data/types';
import { useMediaQuery } from '../lib/useMediaQuery';
import { MarkerGlyph } from './MarkerGlyph';

const MIN_ZOOM = 1;
const MAX_ZOOM = 256;
const MUNICIPALITY_MIN_ZOOM = 6.5;
const MUNICIPALITY_LABEL_MIN_ZOOM = 10.5;
const AUTO_MARKER_LABEL_MIN_ZOOM = 8.5;
const STREET_MAP_MIN_ZOOM = 8.5;
const STREET_TILE_URL = 'https://cyberjapandata.gsi.go.jp/xyz/pale';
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
  { name: '函馆', lng: 140.7290, lat: 41.7687, minZoom: 6.4 },
  { name: '旭川', lng: 142.3648, lat: 43.7706, minZoom: 6.8 },
  { name: '小樽', lng: 141.0020, lat: 43.1907, minZoom: 8.2 },
  { name: '青森', lng: 140.7406, lat: 40.8244, minZoom: 6.4 },
  { name: '盛冈', lng: 141.1527, lat: 39.7036, minZoom: 6.4 },
  { name: '仙台', lng: 140.8694, lat: 38.2682, minZoom: 5.4 },
  { name: '秋田', lng: 140.1024, lat: 39.7186, minZoom: 6.6 },
  { name: '山形', lng: 140.3634, lat: 38.2406, minZoom: 6.6 },
  { name: '福岛', lng: 140.4678, lat: 37.7608, minZoom: 6.3 },
  { name: '水户', lng: 140.4710, lat: 36.3418, minZoom: 6.6 },
  { name: '宇都宫', lng: 139.8828, lat: 36.5550, minZoom: 6.5 },
  { name: '前桥', lng: 139.0608, lat: 36.3895, minZoom: 6.6 },
  { name: '埼玉', lng: 139.6455, lat: 35.8617, minZoom: 6.0 },
  { name: '千叶', lng: 140.1233, lat: 35.6051, minZoom: 6.3 },
  { name: '新潟', lng: 139.0364, lat: 37.9162, minZoom: 5.4 },
  { name: '富山', lng: 137.2113, lat: 36.6953, minZoom: 6.2 },
  { name: '金泽', lng: 136.6562, lat: 36.5613, minZoom: 6.0 },
  { name: '福井', lng: 136.2216, lat: 36.0652, minZoom: 6.4 },
  { name: '甲府', lng: 138.5684, lat: 35.6642, minZoom: 6.6 },
  { name: '长野', lng: 138.1810, lat: 36.6513, minZoom: 6.3 },
  { name: '岐阜', lng: 136.7606, lat: 35.4233, minZoom: 6.3 },
  { name: '静冈', lng: 138.3828, lat: 34.9769, minZoom: 6.0 },
  { name: '滨松', lng: 137.7261, lat: 34.7108, minZoom: 6.4 },
  { name: '津', lng: 136.5058, lat: 34.7186, minZoom: 6.7 },
  { name: '东京', lng: 139.7671, lat: 35.6812, minZoom: 4.6 },
  { name: '横滨', lng: 139.6380, lat: 35.4437, minZoom: 6.0 },
  { name: '名古屋', lng: 136.9066, lat: 35.1815, minZoom: 5.0 },
  { name: '大津', lng: 135.8686, lat: 35.0179, minZoom: 6.5 },
  { name: '京都', lng: 135.7681, lat: 35.0116, minZoom: 5.0 },
  { name: '大阪', lng: 135.5023, lat: 34.6937, minZoom: 5.0 },
  { name: '神户', lng: 135.1955, lat: 34.6901, minZoom: 6.0 },
  { name: '奈良', lng: 135.8050, lat: 34.6851, minZoom: 6.3 },
  { name: '和歌山', lng: 135.1675, lat: 34.2305, minZoom: 6.6 },
  { name: '鸟取', lng: 134.2377, lat: 35.5039, minZoom: 6.7 },
  { name: '松江', lng: 133.0505, lat: 35.4723, minZoom: 6.7 },
  { name: '冈山', lng: 133.9344, lat: 34.6551, minZoom: 6.0 },
  { name: '广岛', lng: 132.4553, lat: 34.3853, minZoom: 5.0 },
  { name: '山口', lng: 131.4738, lat: 34.1785, minZoom: 6.6 },
  { name: '德岛', lng: 134.5594, lat: 34.0703, minZoom: 6.5 },
  { name: '高松', lng: 134.0466, lat: 34.3428, minZoom: 6.4 },
  { name: '福冈', lng: 130.4017, lat: 33.5904, minZoom: 5.0 },
  { name: '松山', lng: 132.7657, lat: 33.8400, minZoom: 5.4 },
  { name: '高知', lng: 133.5311, lat: 33.5597, minZoom: 6.5 },
  { name: '佐贺', lng: 130.3009, lat: 33.2494, minZoom: 6.5 },
  { name: '长崎', lng: 129.8737, lat: 32.7503, minZoom: 6.2 },
  { name: '熊本', lng: 130.7079, lat: 32.7908, minZoom: 6.0 },
  { name: '大分', lng: 131.6097, lat: 33.2396, minZoom: 6.3 },
  { name: '宫崎', lng: 131.4202, lat: 31.9077, minZoom: 6.3 },
  { name: '鹿儿岛', lng: 130.5571, lat: 31.5966, minZoom: 6.0 },
  { name: '日光', lng: 139.5985, lat: 36.7199, minZoom: 7.8 },
  { name: '轻井泽', lng: 138.6367, lat: 36.3484, minZoom: 8.1 },
  { name: '箱根', lng: 139.1069, lat: 35.2324, minZoom: 8.3 },
  { name: '河口湖', lng: 138.7680, lat: 35.5171, minZoom: 8.0 },
  { name: '松本', lng: 137.9680, lat: 36.2380, minZoom: 6.9 },
  { name: '高山', lng: 137.2570, lat: 36.1460, minZoom: 7.4 },
  { name: '别府', lng: 131.4910, lat: 33.2850, minZoom: 7.0 },
];

const REGION_LABELS: Array<{ name: string; en: string; lng: number; lat: number }> = [
  { name: '北海道', en: 'HOKKAIDO', lng: 142.75, lat: 43.35 },
  { name: '东北', en: 'TOHOKU', lng: 140.55, lat: 39.15 },
  { name: '关东', en: 'KANTO', lng: 139.85, lat: 36.15 },
  { name: '中部', en: 'CHUBU', lng: 137.75, lat: 36.10 },
  { name: '近畿', en: 'KANSAI', lng: 135.55, lat: 34.85 },
  { name: '中国', en: 'CHUGOKU', lng: 133.00, lat: 34.95 },
  { name: '四国', en: 'SHIKOKU', lng: 133.60, lat: 33.75 },
  { name: '九州', en: 'KYUSHU', lng: 131.10, lat: 32.45 },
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

interface ScreenMapPoint extends MapPoint {
  screenX: number;
  screenY: number;
}

interface MunicipalityIndexItem {
  feature: MunicipalityFeature;
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

interface MunicipalityShape {
  key: string;
  d: string;
  labelX: number;
  labelY: number;
  area: number;
  name: string;
}

interface StreetTile {
  key: string;
  url: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 选择最接近当前视图分辨率的国土地理院淡色地图瓦片层级。 */
function getStreetTileZoom(projectionScale: number, viewK: number): number {
  const pixelsPerDegree = projectionScale * (Math.PI / 180) * viewK;
  return clamp(Math.round(Math.log2(pixelsPerDegree / (256 / 360))), 8, 18);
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

function estimatePillWidth(label: string): number {
  let units = 0;
  for (const character of Array.from(label)) {
    units += character.charCodeAt(0) < 128 ? 0.58 : 1;
  }
  return Math.ceil(units * 12.8 + 24);
}

function estimateTextWidth(label: string, fontSize: number): number {
  let units = 0;
  for (const character of Array.from(label)) {
    units += character.charCodeAt(0) < 128 ? 0.58 : 1;
  }
  return Math.ceil(units * fontSize);
}

interface MarkerColorSegment {
  color: string;
  d: string;
  slice: boolean;
}

/**
 * 共享地点不把两件作品的颜色混成一个颜色，而是把圆分成等宽色格：
 * 实景点用扇形填满圆心，原型点用等长的彩色圆弧围成一圈。色格之间留白。
 */
function buildMarkerColorSegments(colors: string[], category: PlaceCategory): MarkerColorSegment[] {
  const count = colors.length;
  const slice = category === 'real';
  const radius = slice ? 7.6 : 8.5;
  const span = (Math.PI * 2) / count;
  const gap = Math.min(0.18, span * 0.14);
  return colors.map((color, index) => {
    const start = -Math.PI / 2 + index * span + gap / 2;
    const end = -Math.PI / 2 + (index + 1) * span - gap / 2;
    const x1 = (Math.cos(start) * radius).toFixed(2);
    const y1 = (Math.sin(start) * radius).toFixed(2);
    const x2 = (Math.cos(end) * radius).toFixed(2);
    const y2 = (Math.sin(end) * radius).toFixed(2);
    const largeArc = end - start > Math.PI ? 1 : 0;
    const arc = `A${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`;
    return {
      color,
      slice,
      d: slice ? `M0 0 L${x1} ${y1} ${arc} Z` : `M${x1} ${y1} ${arc}`,
    };
  });
}

function getMunicipalityBounds(feature: MunicipalityFeature): [number, number, number, number] {
  let minLng = Number.POSITIVE_INFINITY;
  let minLat = Number.POSITIVE_INFINITY;
  let maxLng = Number.NEGATIVE_INFINITY;
  let maxLat = Number.NEGATIVE_INFINITY;
  const polygons =
    feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  for (const polygon of polygons) {
    for (const ring of polygon) {
      for (const [lng, lat] of ring) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
    }
  }
  return [minLng, minLat, maxLng, maxLat];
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
  const zoomFrameRef = useRef<number | null>(null);
  const viewRef = useRef<ZoomTransform>(zoomIdentity);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [view, setView] = useState<ZoomTransform>(zoomIdentity);
  const [geo, setGeo] = useState<JapanGeo | null>(null);
  const [municipalities, setMunicipalities] = useState<MunicipalityCollection | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [hoveredPrefecture, setHoveredPrefecture] = useState<string | null>(null);
  const [legendOpen, setLegendOpen] = useState(false);
  const [streetTileZoom, setStreetTileZoom] = useState<number | null>(null);
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine);
  const compactLegend = useMediaQuery('(max-width: 1100px)');

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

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

  // 市区町村界是可选的高倍率细节层：只有用户真的放大到城市尺度才加载。
  const wantsMunicipalities = view.k >= MUNICIPALITY_MIN_ZOOM;
  useEffect(() => {
    if (!wantsMunicipalities || municipalities) return;
    let alive = true;
    loadJapanMunicipalities()
      .then((data) => {
        if (alive) setMunicipalities(data);
      })
      .catch(() => {
        // 细节层失败时仍保留都道府县底图、标注与全部图钉。
      });
    return () => {
      alive = false;
    };
  }, [wantsMunicipalities, municipalities]);

  const projection = useMemo(() => {
    if (!geo || size.width === 0 || size.height === 0) return null;
    return buildProjection(geo, size.width, size.height);
  }, [geo, size.width, size.height]);

  // 街道瓦片只在高倍率下启用；缩放停稳约 180ms 后再切换瓦片层级，
  // 避免连续滚轮 / 双指缩放时同时请求多个层级的上百张图片。
  const desiredStreetTileZoom =
    projection && online && view.k >= STREET_MAP_MIN_ZOOM ? getStreetTileZoom(projection.scale(), view.k) : null;
  useEffect(() => {
    if (desiredStreetTileZoom === null) {
      setStreetTileZoom(null);
      return;
    }
    if (streetTileZoom === desiredStreetTileZoom) return;
    const timer = window.setTimeout(() => setStreetTileZoom(desiredStreetTileZoom), 180);
    return () => window.clearTimeout(timer);
    // 用视口变换本身作为依赖：只要还在拖拽 / 缩放，就持续推迟瓦片层级切换，
    // 停稳约 180ms 后才换瓦片，避免新图片解码插进缩放动画里。
  }, [desiredStreetTileZoom, streetTileZoom, view.k, view.x, view.y]);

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
        bounds: path.bounds(feature),
      })),
      graticule: path(graticule()) ?? '',
      labels: getPrefectureLabels(geo.mainland),
    };
  }, [geo, projection]);

  // 只先计算 1905 个市町村的地理包围盒（很便宜）；投影后的路径、面积与标注点
  // 等到某个市町村真的进入视口时才生成并缓存，避免放大到 6.5× 时一次性卡顿 400ms。
  const municipalityIndex = useMemo<MunicipalityIndexItem[]>(() => {
    if (!municipalities) return [];
    return municipalities.features.map((feature) => {
      const [minLng, minLat, maxLng, maxLat] = getMunicipalityBounds(feature);
      return { feature, minLng, minLat, maxLng, maxLat };
    });
  }, [municipalities]);
  const municipalityShapeCache = useMemo(() => new Map<number, MunicipalityShape>(), [projection]);

  // 高倍率下只绘制当前视口附近的都道府县路径，避免每帧栅格化全国 47 个
  // 高精度多边形（约 8 万顶点）；低倍率时仍是全部 47 个县。
  const visiblePrefectures = useMemo(() => {
    if (!shapes) return [];
    if (view.k < MUNICIPALITY_MIN_ZOOM) return shapes.prefectures;
    const padding = 32;
    const minX = (-view.x - padding) / view.k;
    const maxX = (size.width - view.x + padding) / view.k;
    const minY = (-view.y - padding) / view.k;
    const maxY = (size.height - view.y + padding) / view.k;
    return shapes.prefectures.filter((prefecture) => {
      const [[left, top], [right, bottom]] = prefecture.bounds;
      return right >= minX && left <= maxX && bottom >= minY && top <= maxY;
    });
  }, [shapes, size.width, size.height, view.k, view.x, view.y]);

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

  // 每个地点仍是独立图钉，不再合并为聚合圆点；但只挂载当前视口附近的图钉。
  // 高倍率下通常只剩个位数到十几个，省去对视野外几十个 SVG 节点的逐帧重算。
  const renderedPoints = useMemo<ScreenMapPoint[]>(() => {
    const margin = 28;
    const visible: ScreenMapPoint[] = [];
    for (const point of basePoints) {
      const screenX = point.x * view.k + view.x;
      const screenY = point.y * view.k + view.y;
      if (screenX < -margin || screenX > size.width + margin || screenY < -margin || screenY > size.height + margin) {
        continue;
      }
      visible.push({ ...point, screenX, screenY });
    }
    return visible.sort(
      (a, b) =>
        Number(a.place.location.id === selectedId) - Number(b.place.location.id === selectedId),
    );
  }, [basePoints, selectedId, size.width, size.height, view.k, view.x, view.y]);

  const activePrefecture =
    places.find((place) => place.location.id === selectedId)?.location.prefectureCode ?? null;

  const categoryCounts = useMemo(() => {
    const counts: Record<PlaceCategory, number> = { real: 0, prototype: 0, fiction: 0, gone: 0 };
    for (const place of places) counts[place.location.category] += 1;
    return counts;
  }, [places]);

  // 图例颜色会随筛选结果变化：只剩一部作品时使用该作品的主色。
  const visibleWorks = useMemo(() => {
    const map = new Map<string, PlaceView['appearances'][number]['work']>();
    for (const place of places) {
      for (const appearance of place.appearances) map.set(appearance.work.id, appearance.work);
    }
    return [...map.values()];
  }, [places]);

  const mapPalette = {
    '--legend-color': visibleWorks.length === 1 ? visibleWorks[0].color : '#33443f',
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
        // 滚轮和拖拽一帧内可能触发多次 zoom 事件；合并为一次 React 渲染，
        // 避免重复计算图钉、视野内市区町村边界和标签碰撞。
        if (zoomFrameRef.current !== null) return;
        zoomFrameRef.current = window.requestAnimationFrame(() => {
          zoomFrameRef.current = null;
          setView(viewRef.current);
        });
      });

    zoomRef.current = behavior;
    selection.call(behavior);
    selection.interrupt();
    selection.call(behavior.transform, zoomIdentity);
    viewRef.current = zoomIdentity;
    setView(zoomIdentity);

    return () => {
      if (zoomFrameRef.current !== null) {
        window.cancelAnimationFrame(zoomFrameRef.current);
        zoomFrameRef.current = null;
      }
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
    // 地图的投影中心落在日本海一侧；若始终按视口中心放大，连续点「+」会一路
    // 放大到空海面。没有选中地点时，以当前离视口中心最近的图钉为锚点，
    // 让每次放大都落在真实地点所在陆地上，而不是漂向海面。
    const transform = viewRef.current;
    let anchorX = size.width / 2;
    let anchorY = size.height / 2;
    const selectedPoint = selectedId ? basePoints.find((point) => point.place.location.id === selectedId) : null;
    if (selectedPoint) {
      anchorX = selectedPoint.x * transform.k + transform.x;
      anchorY = selectedPoint.y * transform.k + transform.y;
    } else if (basePoints.length > 0) {
      const centerX = size.width / 2;
      const centerY = size.height / 2;
      let nearestPoint = basePoints[0];
      let nearestDistance = Number.POSITIVE_INFINITY;
      for (const point of basePoints) {
        const screenX = point.x * transform.k + transform.x;
        const screenY = point.y * transform.k + transform.y;
        const distance = Math.hypot(screenX - centerX, screenY - centerY);
        if (distance < nearestDistance) {
          nearestPoint = point;
          nearestDistance = distance;
        }
      }
      anchorX = nearestPoint.x * transform.k + transform.x;
      anchorY = nearestPoint.y * transform.k + transform.y;
    }
    anchorX = clamp(anchorX, 0, size.width);
    anchorY = clamp(anchorY, 0, size.height);
    const selection = select(svg);
    selection.interrupt();
    if (prefersReducedMotion()) {
      selection.call(behavior.scaleBy, factor, [anchorX, anchorY]);
    } else {
      selection.transition().duration(260).call(behavior.scaleBy, factor, [anchorX, anchorY]);
    }
  };

  const handleMarkerKeyDown = (event: KeyboardEvent<SVGGElement>, locationId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(locationId);
    }
  };

  const stopPointerBubble = (event: ReactMouseEvent | ReactTouchEvent) => {
    event.stopPropagation();
  };

  const showRegionLabels = view.k < 2.35;
  const showPrefectureLabels = view.k >= 2.35 && view.k < 8.5;
  const showCityLabels = view.k >= 4.5;

  const projectedLabel = (lng: number, lat: number) => {
    if (!projection) return null;
    const point = projection([lng, lat]);
    if (!point) return null;
    return [point[0] * view.k + view.x, point[1] * view.k + view.y] as const;
  };

  // 放大早期同时显示都道府县名与主要城市名；同名时只保留都道府县标注，
  // 等县名退场后再由城市标注接替，避免「富山 / 富山」这样的重复文字。
  const visiblePrefectureNames = new Set<string>();
  if (showPrefectureLabels && shapes) {
    for (const label of shapes.labels as PrefectureLabel[]) {
      const point = projectedLabel(label.lng, label.lat);
      if (!point) continue;
      if (point[0] < -16 || point[0] > size.width + 16 || point[1] < -12 || point[1] > size.height + 18) continue;
      visiblePrefectureNames.add(label.name);
    }
  }

  // 放大到城市尺度后，只自动展开互不碰撞的图钉名称；其余图钉仍可悬停、
  // 键盘聚焦或选中后查看名称，避免 82 个名称同时铺满屏幕。
  const autoMarkerLabels = new Map<string, { dx: number; dy: number }>();
  if (view.k >= AUTO_MARKER_LABEL_MIN_ZOOM) {
    const placedBoxes: Array<{ x: number; y: number; width: number; height: number }> = [];
    const candidates = renderedPoints
      .map((point) => ({
        point,
        screenX: point.screenX,
        screenY: point.screenY,
      }))
      .filter(
        ({ screenX, screenY }) =>
          screenX >= 20 && screenX <= size.width - 20 && screenY >= 20 && screenY <= size.height - 20,
      )
      .sort((a, b) => {
        const aSelected = a.point.place.location.id === selectedId;
        const bSelected = b.point.place.location.id === selectedId;
        if (aSelected !== bSelected) return Number(bSelected) - Number(aSelected);
        const aDistance = Math.hypot(a.screenX - size.width / 2, a.screenY - size.height / 2);
        const bDistance = Math.hypot(b.screenX - size.width / 2, b.screenY - size.height / 2);
        return aDistance - bDistance;
      });

    for (const { point, screenX, screenY } of candidates) {
      const location = point.place.location;
      const label = location.name;
      const pillWidth = Math.min(estimatePillWidth(label), Math.max(120, size.width - 24));
      const placements = [
        { dx: 17, dy: -14 },
        { dx: -17 - pillWidth, dy: -14 },
        { dx: -pillWidth / 2, dy: -36 },
        { dx: -pillWidth / 2, dy: 17 },
      ];
      for (const placement of placements) {
        const box = {
          x: screenX + placement.dx,
          y: screenY + placement.dy,
          width: pillWidth,
          height: 28,
        };
        if (box.x < 8 || box.x + box.width > size.width - 8 || box.y < 8 || box.y + box.height > size.height - 8) continue;
        const overlaps = placedBoxes.some(
          (other) =>
            box.x < other.x + other.width + 4 &&
            box.x + box.width + 4 > other.x &&
            box.y < other.y + other.height + 4 &&
            box.y + box.height + 4 > other.y,
        );
        if (overlaps) continue;
        placedBoxes.push(box);
        autoMarkerLabels.set(location.id, placement);
        break;
      }
    }
  }

  // 只把当前视口内的市区町村路径挂到 SVG；投影路径与标注数据按需生成并缓存，
  // 平移 / 缩放时不再重算 1905 个市町村，只补充新进入视野的少量条目。
  const visibleMunicipalities = useMemo(() => {
    if (view.k < MUNICIPALITY_MIN_ZOOM || municipalityIndex.length === 0 || !projection) return [];
    const path = geoPath(projection);
    const padding = 24;
    const northWest = projection.invert?.([(-view.x - padding) / view.k, (-view.y - padding) / view.k]);
    const southEast = projection.invert?.([
      (size.width - view.x + padding) / view.k,
      (size.height - view.y + padding) / view.k,
    ]);
    if (!northWest || !southEast) return [];
    const minLng = Math.min(northWest[0], southEast[0]);
    const maxLng = Math.max(northWest[0], southEast[0]);
    const minLat = Math.min(northWest[1], southEast[1]);
    const maxLat = Math.max(northWest[1], southEast[1]);
    const result: MunicipalityShape[] = [];
    for (let index = 0; index < municipalityIndex.length; index += 1) {
      const item = municipalityIndex[index];
      if (item.maxLng < minLng || item.minLng > maxLng || item.maxLat < minLat || item.minLat > maxLat) continue;
      let shape = municipalityShapeCache.get(index);
      if (!shape) {
        const d = path(item.feature) ?? '';
        const [labelX, labelY] = path.centroid(item.feature);
        const area = path.area(item.feature);
        shape = {
          key: `${item.feature.properties.code || item.feature.properties.name}-${index}`,
          d,
          labelX: Number.isFinite(labelX) ? labelX : 0,
          labelY: Number.isFinite(labelY) ? labelY : 0,
          area: Number.isFinite(area) ? area : 0,
          name: item.feature.properties.name,
        };
        municipalityShapeCache.set(index, shape);
      }
      if (shape.d) result.push(shape);
    }
    return result;
  }, [municipalityIndex, municipalityShapeCache, projection, size.width, size.height, view.k, view.x, view.y]);

  // 高倍率街道底图：按需加载国土地理院淡色地图瓦片（道路、铁路、建筑轮廓与地名）。
  // 瓦片作为 <image> 放进取景变换内，与本地矢量边界 / 图钉共用同一个投影坐标系。
  const visibleStreetTiles = useMemo<StreetTile[]>(() => {
    if (!projection?.invert || streetTileZoom === null || view.k < STREET_MAP_MIN_ZOOM) return [];
    const pad = 12;
    const northWest = projection.invert([(-view.x - pad) / view.k, (-view.y - pad) / view.k]);
    const southEast = projection.invert([
      (size.width - view.x + pad) / view.k,
      (size.height - view.y + pad) / view.k,
    ]);
    if (!northWest || !southEast) return [];
    const z = streetTileZoom;
    const n = 2 ** z;
    const tileX = (lng: number) => Math.floor(((lng + 180) / 360) * n);
    const tileY = (lat: number) => {
      const rad = clamp(lat, -85.05112878, 85.05112878) * (Math.PI / 180);
      return Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
    };
    const minX = Math.max(0, tileX(Math.min(northWest[0], southEast[0])) - 1);
    const maxX = Math.min(n - 1, tileX(Math.max(northWest[0], southEast[0])) + 1);
    const minY = Math.max(0, Math.min(tileY(northWest[1]), tileY(southEast[1])) - 1);
    const maxY = Math.min(n - 1, Math.max(tileY(northWest[1]), tileY(southEast[1])) + 1);
    if ((maxX - minX + 1) * (maxY - minY + 1) > 180) return [];
    const tiles: StreetTile[] = [];
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const west = (x / n) * 360 - 180;
        const east = ((x + 1) / n) * 360 - 180;
        const north = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
        const south = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 1)) / n))) * 180) / Math.PI;
        const topLeft = projection([west, north]);
        const bottomRight = projection([east, south]);
        if (!topLeft || !bottomRight) continue;
        tiles.push({
          key: `street-${z}-${x}-${y}`,
          url: `${STREET_TILE_URL}/${z}/${x}/${y}.png`,
          x: topLeft[0],
          y: topLeft[1],
          width: bottomRight[0] - topLeft[0],
          height: bottomRight[1] - topLeft[1],
        });
      }
    }
    return tiles;
  }, [projection, streetTileZoom, size.width, size.height, view.x, view.y, view.k]);

  // 更高倍率时显示互不碰撞的市区町村名，让「金沢市 / 白山市 / 野々市市」这类
  // 城市内部细节真正可读；城市与图钉标注留给后面的更高优先级图层。
  const visibleMunicipalityLabels = useMemo(() => {
    if (view.k < MUNICIPALITY_LABEL_MIN_ZOOM || visibleMunicipalities.length === 0) return [];
    const placed: Array<{ x: number; y: number; width: number; height: number }> = [];
    if (showCityLabels) {
      for (const city of CITY_LABELS) {
        if (view.k < city.minZoom) continue;
        const point = projectedLabel(city.lng, city.lat);
        if (!point) continue;
        if (point[0] < -30 || point[0] > size.width + 30 || point[1] < -14 || point[1] > size.height + 20) continue;
        placed.push({
          x: point[0] - 3,
          y: point[1] - 8,
          width: estimateTextWidth(city.name, 10) + 16,
          height: 17,
        });
      }
    }
    const boxes = placed;
    const result: Array<{ key: string; name: string; x: number; y: number }> = [];
    const sorted = [...visibleMunicipalities].sort((a, b) => b.area - a.area);
    for (const municipality of sorted) {
      if (!municipality.name) continue;
      const x = municipality.labelX * view.k + view.x;
      const y = municipality.labelY * view.k + view.y;
      const width = estimateTextWidth(municipality.name, 10) + 10;
      if (x < width / 2 + 8 || x > size.width - width / 2 - 8 || y < 16 || y > size.height - 16) continue;
      const box = { x: x - width / 2, y: y - 8, width, height: 17 };
      const overlaps = boxes.some(
        (other) =>
          box.x < other.x + other.width + 4 &&
          box.x + box.width + 4 > other.x &&
          box.y < other.y + other.height + 3 &&
          box.y + box.height + 3 > other.y,
      );
      if (overlaps) continue;
      boxes.push(box);
      result.push({ key: municipality.key, name: municipality.name, x, y });
    }
    return result;
  }, [visibleMunicipalities, view.x, view.y, view.k, size.width, size.height, showCityLabels]);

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
              {view.k < MUNICIPALITY_MIN_ZOOM ? (
                <path d={shapes.graticule} className="map-graticule" aria-hidden="true" />
              ) : null}
              <g className={`map-prefectures${view.k >= 4 ? ' is-flat' : ''}`}>
                {visiblePrefectures.map((prefecture) => (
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
              {visibleStreetTiles.length > 0 ? (
                <>
                  <g className="map-street-tiles" aria-hidden="true">
                    {visibleStreetTiles.map((tile) => (
                      <image
                        key={tile.key}
                        className="map-street-tile"
                        href={tile.url}
                        x={tile.x}
                        y={tile.y}
                        width={tile.width}
                        height={tile.height}
                        preserveAspectRatio="none"
                        onLoad={(event) => event.currentTarget.setAttribute('data-loaded', 'true')}
                        onError={(event) => {
                          event.currentTarget.setAttribute('visibility', 'hidden');
                          event.currentTarget.setAttribute('data-failed', 'true');
                        }}
                      />
                    ))}
                  </g>
                  <g className="map-prefecture-outlines" aria-hidden="true">
                    {visiblePrefectures.map((prefecture) => (
                      <path
                        key={`outline-${prefecture.code}`}
                        d={prefecture.d}
                        className={`map-prefecture-outline${activePrefecture === prefecture.code ? ' is-active' : ''}`}
                      />
                    ))}
                  </g>
                </>
              ) : null}
              {visibleMunicipalities.length > 0 ? (
                <g className="map-municipalities" aria-hidden="true">
                  {visibleMunicipalities.map((municipality) => (
                    <path
                      key={municipality.key}
                      d={municipality.d}
                      className="map-municipality"
                      data-municipality={municipality.name}
                    />
                  ))}
                </g>
              ) : null}
            </g>

            {showRegionLabels ? (
              <g className="map-region-labels" aria-hidden="true">
                {REGION_LABELS.map((label) => {
                  const point = projectedLabel(label.lng, label.lat);
                  if (!point) return null;
                  if (point[0] < -60 || point[0] > size.width + 60 || point[1] < -30 || point[1] > size.height + 30) return null;
                  return (
                    <g
                      key={label.en}
                      className="map-region-label"
                      transform={`translate(${point[0]},${point[1]})`}
                    >
                      <text textAnchor="middle" className="map-region-label__jp">
                        {label.name}
                      </text>
                      <text textAnchor="middle" y="14" className="map-region-label__en">
                        {label.en}
                      </text>
                    </g>
                  );
                })}
              </g>
            ) : null}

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

            {visibleMunicipalityLabels.length > 0 ? (
              <g className="map-municipality-labels" aria-hidden="true">
                {visibleMunicipalityLabels.map((label) => (
                  <text key={label.key} x={label.x} y={label.y} textAnchor="middle" className="map-municipality-label">
                    {label.name}
                  </text>
                ))}
              </g>
            ) : null}

            <g className="map-nodes">
              {renderedPoints.map((point) => {
                const { place } = point;
                const location = place.location;
                const selected = location.id === selectedId;
                const label = location.name;
                const { screenX, screenY } = point;
                const pillWidth = Math.min(estimatePillWidth(label), Math.max(120, size.width - 24));
                let pillX = screenX + 17;
                if (pillX + pillWidth > size.width - 12) pillX = screenX - 17 - pillWidth;
                pillX = clamp(pillX, 12, Math.max(12, size.width - 12 - pillWidth));
                const pillY = screenY < 68 ? 15 : -33;
                const autoLabel = autoMarkerLabels.get(location.id);
                const countLabel = place.appearances.length > 1 ? `，${place.appearances.length} 段故事` : '';
                const workColors = [...new Set(place.appearances.map((appearance) => appearance.work.color))];
                const shared = workColors.length > 1;
                const markerColor = shared ? '#33443f' : (workColors[0] ?? '#33443f');
                const colorSegments = shared ? buildMarkerColorSegments(workColors, location.category) : [];
                return (
                  <g
                    key={`marker-${location.id}`}
                    className={`map-node map-marker map-marker--${location.category}${selected ? ' is-selected' : ''}${shared ? ' map-marker--shared' : ''}`}
                    transform={`translate(${screenX},${screenY})`}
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
                    {shared ? (
                      <g className="marker__segments" aria-hidden="true">
                        {colorSegments.map((segment, index) => (
                          <path
                            key={`${location.id}-${index}`}
                            d={segment.d}
                            className={`marker__segment ${segment.slice ? 'marker__segment--slice' : 'marker__segment--ring'}`}
                            {...(segment.slice ? { fill: segment.color } : { fill: 'none', stroke: segment.color })}
                            data-work-color={segment.color}
                          />
                        ))}
                      </g>
                    ) : null}
                    {location.category === 'real' ? <circle className="marker__dot" r="2.3" /> : null}
                    {location.category === 'prototype' ? <circle className="marker__dot" r="3.1" /> : null}
                    {location.category === 'fiction' ? <circle className="marker__dot marker__dot--small" r="1.9" /> : null}
                    {location.category === 'gone' ? <path className="marker__slash" d="M -4.2 4.2 L 4.2 -4.2" /> : null}
                    <g
                      className="marker-pill"
                      transform={`translate(${autoLabel ? autoLabel.dx : pillX - screenX},${autoLabel ? autoLabel.dy : pillY})`}
                      style={autoLabel ? { opacity: 1 } : undefined}
                      aria-hidden="true"
                    >
                      <rect width={pillWidth} height="28" rx="14" />
                      <text x={pillWidth / 2} y="18.2" textAnchor="middle">
                        {label}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>

            {showCityLabels ? (
              <g className="map-city-labels" aria-hidden="true">
                {CITY_LABELS.filter(
                  (city) =>
                    view.k >= city.minZoom &&
                    !(showPrefectureLabels && visiblePrefectureNames.has(city.name)),
                ).map((city) => {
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
          <span className="map-count__hint">点击图钉查看</span>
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
        <span>
          BASEMAP · MLIT / CC BY 4.0{visibleStreetTiles.length > 0 ? ' + 国土地理院' : ''}
        </span>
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
