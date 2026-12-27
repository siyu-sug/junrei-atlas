import type { Location, PlaceCategory, RegionId } from '../data/types';
import type { Catalog } from './catalog';

export type MarkStatus = 'want' | 'visited';
export type PlaceMarks = Record<string, MarkStatus>;
export type MarkScope = 'want' | 'visited' | 'all';
export type CategoryFilter = 'all' | PlaceCategory;

export const MARKS_STORAGE_KEY = 'junrei-atlas:journey:v1';
export const CATEGORY_FILTERS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'real', label: '实景可访' },
  { id: 'prototype', label: '原型联想' },
  { id: 'fiction', label: '虚构设定' },
  { id: 'gone', label: '已不复在' },
];

/** 从北到南的地区顺序，用作跨地区路线的粗排序。 */
const REGION_ROUTE_ORDER: RegionId[] = [
  'hokkaido',
  'tohoku',
  'kanto',
  'chubu',
  'kansai',
  'chugoku',
  'shikoku',
  'kyushu',
];

export function isCategoryFilter(value: string | null): value is CategoryFilter {
  return value === 'all' || value === 'real' || value === 'prototype' || value === 'fiction' || value === 'gone';
}

export function parseStoredMarks(raw: string | null, validIds?: ReadonlySet<string>): PlaceMarks {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: PlaceMarks = {};
    for (const [id, status] of Object.entries(parsed)) {
      if ((status === 'want' || status === 'visited') && (!validIds || validIds.has(id))) {
        result[id] = status;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function loadMarks(validIds?: ReadonlySet<string>): PlaceMarks {
  if (typeof window === 'undefined') return {};
  try {
    return parseStoredMarks(window.localStorage.getItem(MARKS_STORAGE_KEY), validIds);
  } catch {
    return {};
  }
}

export function saveMarks(marks: PlaceMarks): void {
  try {
    window.localStorage.setItem(MARKS_STORAGE_KEY, JSON.stringify(marks));
  } catch {
    // 隐私模式或禁用存储时，清单仍可在当前页面会话使用。
  }
}

export function countMarks(marks: PlaceMarks): { want: number; visited: number; total: number } {
  let want = 0;
  let visited = 0;
  for (const status of Object.values(marks)) {
    if (status === 'want') want += 1;
    else if (status === 'visited') visited += 1;
  }
  return { want, visited, total: want + visited };
}

export function distanceKm(a: Pick<Location, 'lat' | 'lng'>, b: Pick<Location, 'lat' | 'lng'>): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  if (km < 1000) return `${Math.round(km)} km`;
  return `${Math.round(km).toLocaleString('en-US')} km`;
}

export interface RouteStop {
  location: Location;
  mark: MarkStatus;
  distanceFromPreviousKm: number;
}

export interface RouteDay {
  day: number;
  stops: RouteStop[];
}

/** 同一地区内从北端出发的最近邻排序，减少折返。 */
function nearestNeighbourOrder(locations: Location[]): Location[] {
  if (locations.length <= 2) return [...locations].sort((a, b) => b.lat - a.lat);
  const remaining = [...locations].sort((a, b) => b.lat - a.lat || a.lng - b.lng);
  const ordered = [remaining.shift()!];
  while (remaining.length) {
    const last = ordered[ordered.length - 1];
    let bestIndex = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    remaining.forEach((candidate, index) => {
      const distance = distanceKm(last, candidate);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    });
    ordered.push(remaining.splice(bestIndex, 1)[0]);
  }
  return ordered;
}

export function getMarkedLocations(catalog: Catalog, marks: PlaceMarks, scope: MarkScope): Location[] {
  return catalog.locations.filter((location) => {
    const mark = marks[location.id];
    return Boolean(mark && (scope === 'all' || mark === scope));
  });
}

/**
 * 先生成一条从北到南的顺路序列，再按旅行天数平均切分。
 * 同地区使用最近邻；两日路线即这条序列的前半 / 后半，不会特意拆分城市。
 */
export function buildJourneyDays(
  catalog: Catalog,
  marks: PlaceMarks,
  scope: MarkScope,
  days: 1 | 2,
): RouteDay[] {
  const selected = new Set(getMarkedLocations(catalog, marks, scope).map((location) => location.id));
  const ordered = REGION_ROUTE_ORDER.flatMap((region) =>
    nearestNeighbourOrder(catalog.locations.filter((location) => selected.has(location.id) && location.region === region)),
  );
  if (ordered.length === 0) return [];

  const dayGroups: Location[][] = days === 1 ? [ordered] : [ordered.slice(0, Math.ceil(ordered.length / 2)), ordered.slice(Math.ceil(ordered.length / 2))].filter((group) => group.length > 0);
  return dayGroups.map((group, dayIndex) => ({
    day: dayIndex + 1,
    stops: group.map((location, index) => ({
      location,
      mark: marks[location.id],
      distanceFromPreviousKm: index === 0 ? 0 : distanceKm(group[index - 1], location),
    })),
  }));
}

/** Google Maps 网页版路线 URL（不需要 API Key）。waypoints 不包含起终点。 */
export function buildGoogleMapsUrl(stops: RouteStop[], travelMode: 'driving' | 'transit' | 'walking' = 'driving'): string | null {
  if (stops.length === 0) return null;
  const point = (stop: RouteStop) => `${stop.location.lat},${stop.location.lng}`;
  if (stops.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(point(stops[0]))}`;
  }
  const params = new URLSearchParams({ api: '1', origin: point(stops[0]), destination: point(stops[stops.length - 1]), travelmode: travelMode });
  if (stops.length > 2) params.set('waypoints', stops.slice(1, -1).map(point).join('|'));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function chunkRouteStops(stops: RouteStop[], size = 10): RouteStop[][] {
  const chunks: RouteStop[][] = [];
  for (let index = 0; index < stops.length; index += size) chunks.push(stops.slice(index, index + size));
  return chunks;
}
