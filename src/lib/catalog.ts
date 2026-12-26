import type { Dataset } from '../data/dataset';
import type { Location, PlaceView, ResolvedAppearance, Work } from '../data/types';

export interface Catalog {
  works: Work[];
  locations: Location[];
  appearances: ResolvedAppearance[];
  workMap: Map<string, Work>;
  locationMap: Map<string, Location>;
  scenesByLocation: Map<string, ResolvedAppearance[]>;
  scenesByWork: Map<string, ResolvedAppearance[]>;
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/**
 * 校验并索引数据。
 * - 作品 id、地点 id 必须唯一
 * - 场景必须引用已经存在的作品与地点
 * - 地点坐标必须合法；不同地点不允许使用同一个 id（即使名字一样）
 */
export function buildCatalog(dataset: Dataset): Catalog {
  const workMap = new Map<string, Work>();
  const locationMap = new Map<string, Location>();
  const scenesByLocation = new Map<string, ResolvedAppearance[]>();
  const scenesByWork = new Map<string, ResolvedAppearance[]>();

  for (const work of dataset.works) {
    assert(work.id.trim().length > 0, '作品 id 不能为空');
    assert(!workMap.has(work.id), `作品 id 重复：${work.id}`);
    workMap.set(work.id, work);
    scenesByWork.set(work.id, []);
  }

  for (const location of dataset.locations) {
    assert(location.id.trim().length > 0, '地点 id 不能为空');
    assert(!locationMap.has(location.id), `地点 id 重复：${location.id}`);
    assert(
      Number.isFinite(location.lat) && location.lat >= 20 && location.lat <= 50,
      `地点 ${location.id} 的纬度不在日本地图范围内`,
    );
    assert(
      Number.isFinite(location.lng) && location.lng >= 120 && location.lng <= 155,
      `地点 ${location.id} 的经度不在日本地图范围内`,
    );
    locationMap.set(location.id, location);
    scenesByLocation.set(location.id, []);
  }

  const appearances: ResolvedAppearance[] = [];
  dataset.appearances.forEach((appearance, index) => {
    const work = workMap.get(appearance.workId);
    const location = locationMap.get(appearance.locationId);
    assert(work, `场景引用了不存在的作品：${appearance.workId}`);
    assert(location, `场景引用了不存在的地点：${appearance.locationId}`);
    const resolved: ResolvedAppearance = {
      ...appearance,
      id: `${appearance.workId}:${appearance.locationId}:${index}`,
      work,
      location,
    };
    appearances.push(resolved);
    scenesByLocation.get(location.id)!.push(resolved);
    scenesByWork.get(work.id)!.push(resolved);
  });

  // 同一地点的多个作品场景固定按作品在 WORKS 中的顺序排列；同一作品内保留录入顺序。
  const workOrder = new Map(dataset.works.map((work, index) => [work.id, index]));
  for (const list of scenesByLocation.values()) {
    list.sort((a, b) => (workOrder.get(a.workId) ?? 0) - (workOrder.get(b.workId) ?? 0));
  }

  return {
    works: dataset.works,
    locations: dataset.locations,
    appearances,
    workMap,
    locationMap,
    scenesByLocation,
    scenesByWork,
  };
}

function searchableText(view: PlaceView): string {
  const { location, appearances } = view;
  const pieces: string[] = [
    location.name,
    location.jpName ?? '',
    location.prefecture,
    location.locality,
    ...appearances.flatMap((appearance) => [
      appearance.sceneTitle,
      appearance.synopsis,
      appearance.work.title,
      appearance.work.subtitle,
      ...appearance.chapters,
      ...(appearance.characters ?? []),
      appearance.quote?.text ?? '',
    ]),
  ];
  return pieces.join('\n').normalize('NFKC').toLocaleLowerCase();
}

export function matchesQuery(view: PlaceView, query: string): boolean {
  const trimmed = query.trim().normalize('NFKC').toLocaleLowerCase();
  if (!trimmed) return true;
  const haystack = searchableText(view);
  return trimmed.split(/\s+/u).every((token) => haystack.includes(token));
}

/**
 * 核心筛选：
 * 1. 只保留选中作品下的地点视图；
 * 2. 同一地点无论被几部作品、几个章节写到，都只出现一次；
 * 3. 再应用全文搜索。
 */
export function getVisiblePlaces(
  catalog: Catalog,
  selectedWorkIds: ReadonlySet<string>,
  query = '',
): PlaceView[] {
  const result: PlaceView[] = [];
  for (const location of catalog.locations) {
    const allAppearances = catalog.scenesByLocation.get(location.id) ?? [];
    const appearances = allAppearances.filter((appearance) => selectedWorkIds.has(appearance.workId));
    if (appearances.length === 0) continue;
    const view: PlaceView = { location, appearances, allAppearances };
    if (matchesQuery(view, query)) result.push(view);
  }
  return result;
}

export function getPlaceView(catalog: Catalog, locationId: string, selectedWorkIds: ReadonlySet<string>): PlaceView | null {
  const location = catalog.locationMap.get(locationId);
  if (!location) return null;
  const allAppearances = catalog.scenesByLocation.get(locationId) ?? [];
  const appearances = allAppearances.filter((appearance) => selectedWorkIds.has(appearance.workId));
  return { location, appearances, allAppearances };
}

export function getWorkLocationCounts(catalog: Catalog): Map<string, number> {
  return new Map(
    catalog.works.map((work) => {
      const scenes = catalog.scenesByWork.get(work.id) ?? [];
      return [work.id, new Set(scenes.map((scene) => scene.locationId)).size];
    }),
  );
}

export function countUniquePrefectures(places: PlaceView[]): number {
  const codes = new Set<string>();
  for (const place of places) {
    if (place.location.prefectureCode) codes.add(place.location.prefectureCode);
  }
  return codes.size;
}

export function selectedWorksLabel(catalog: Catalog, selectedWorkIds: ReadonlySet<string>): string {
  const selected = catalog.works.filter((work) => selectedWorkIds.has(work.id));
  if (selected.length === 0) return '未选择作品';
  if (selected.length === catalog.works.length) return catalog.works.map((work) => `《${work.title}》`).join('、');
  if (selected.length <= 2) return selected.map((work) => `《${work.title}》`).join('、');
  return `${selected.slice(0, 2).map((work) => `《${work.title}》`).join('、')} 等 ${selected.length} 部`;
}
