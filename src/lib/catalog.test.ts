import { describe, expect, it } from 'vitest';
import { DATASET } from '../data/dataset';
import type { Appearance, Location, Work } from '../data/types';
import {
  buildCatalog,
  countUniquePrefectures,
  getPlaceView,
  getVisiblePlaces,
  getWorkLocationCounts,
  matchesQuery,
} from './catalog';
import { formatCoordinates, getExternalMap } from './format';

const alpha: Work = {
  id: 'alpha',
  title: '作品甲',
  subtitle: '第一季',
  creator: '作者甲',
  period: '2026',
  color: '#111111',
  tint: '#eeeeee',
  mark: '甲',
  descriptor: '测试作品甲',
};

const beta: Work = { ...alpha, id: 'beta', title: '作品乙', mark: '乙', color: '#222222' };

function loc(id: string, lat: number, lng: number): Location {
  return {
    id,
    name: `地点 ${id}`,
    prefecture: '东京都',
    prefectureCode: '13',
    locality: '测试区',
    region: 'kanto',
    lat,
    lng,
    category: 'real',
    precision: 'exact',
    focusZoom: 9,
    access: '测试交通',
    tip: '测试提示',
  };
}

function appearance(locationId: string, workId: string, sceneTitle: string, synopsis = ''): Appearance {
  return { locationId, workId, sceneTitle, synopsis, chapters: ['第一话'] };
}

const fixture = {
  works: [alpha, beta],
  locations: [loc('shared', 35.7, 139.7), loc('alpha-only', 35.6, 139.6), loc('beta-only', 35.8, 139.8)],
  appearances: [
    appearance('shared', 'alpha', '甲的第一幕'),
    appearance('shared', 'alpha', '甲的第二幕'),
    appearance('shared', 'beta', '乙的共享场景'),
    appearance('alpha-only', 'alpha', '甲独有场景', '樱花与海'),
    appearance('beta-only', 'beta', '乙独有场景'),
  ],
};

describe('location deduplication and work filtering', () => {
  const catalog = buildCatalog(fixture);

  it('renders one place for a location even when several scenes reference it', () => {
    const both = getVisiblePlaces(catalog, new Set(['alpha', 'beta']));
    expect(both).toHaveLength(3);
    const shared = both.find((place) => place.location.id === 'shared');
    expect(shared?.appearances.map((scene) => scene.sceneTitle)).toEqual([
      '甲的第一幕',
      '甲的第二幕',
      '乙的共享场景',
    ]);
  });

  it('filters by selected works and merges the shared pin when both are selected', () => {
    const onlyAlpha = getVisiblePlaces(catalog, new Set(['alpha']));
    const onlyBeta = getVisiblePlaces(catalog, new Set(['beta']));
    expect(onlyAlpha.map((place) => place.location.id)).toEqual(['shared', 'alpha-only']);
    expect(onlyBeta.map((place) => place.location.id)).toEqual(['shared', 'beta-only']);
    expect(onlyBeta[0].appearances).toHaveLength(1);
    const shared = onlyAlpha.find((place) => place.location.id === 'shared');
    expect(shared?.appearances).toHaveLength(2);
    expect(shared?.appearances.every((scene) => scene.workId === 'alpha')).toBe(true);
  });

  it('returns no places when no work is selected, rather than silently re-selecting everything', () => {
    expect(getVisiblePlaces(catalog, new Set())).toEqual([]);
  });

  it('searches only inside the selected works', () => {
    const onlyAlpha = getVisiblePlaces(catalog, new Set(['alpha']), '樱花');
    expect(onlyAlpha.map((place) => place.location.id)).toEqual(['alpha-only']);
    expect(getVisiblePlaces(catalog, new Set(['alpha']), '乙独有')).toEqual([]);
    expect(getVisiblePlaces(catalog, new Set(['beta']), '乙独有')).toHaveLength(1);
  });

  it('counts unique locations per work', () => {
    expect(getWorkLocationCounts(catalog).get('alpha')).toBe(2);
    expect(getWorkLocationCounts(catalog).get('beta')).toBe(2);
  });

  it('handles multi-token and case-insensitive queries', () => {
    const view = getVisiblePlaces(catalog, new Set(['alpha'])).find((p) => p.location.id === 'alpha-only')!;
    expect(matchesQuery(view, '樱花 海')).toBe(true);
    expect(matchesQuery(view, '樱花 不存在')).toBe(false);
  });
});

describe('dataset integrity', () => {
  const catalog = buildCatalog(DATASET);

  it('contains three works, 100 uniquely located places, and 104 scenes', () => {
    expect(catalog.works.map((work) => work.id)).toEqual(['dragon-raja', 'conan', 'your-name']);
    expect(catalog.locations).toHaveLength(100);
    expect(catalog.appearances).toHaveLength(104);
    expect(new Set(catalog.locations.map((location) => location.id)).size).toBe(100);
    expect(new Set(catalog.locations.map((location) => `${location.lat},${location.lng}`)).size).toBe(100);
  });

  it('covers all 45 places for the Dragon Raja filter', () => {
    const visible = getVisiblePlaces(catalog, new Set(['dragon-raja']));
    expect(visible).toHaveLength(45);
    expect(countUniquePrefectures(visible)).toBe(14);
    expect(getWorkLocationCounts(catalog).get('dragon-raja')).toBe(45);
  });

  it('adds 40 Conan places across 18 prefectures', () => {
    const visible = getVisiblePlaces(catalog, new Set(['conan']));
    expect(visible).toHaveLength(40);
    expect(countUniquePrefectures(visible)).toBe(18);
    expect(getWorkLocationCounts(catalog).get('conan')).toBe(40);
  });

  it('adds 19 Your Name places across 5 prefectures and shares Nagoya Station with Conan', () => {
    const visible = getVisiblePlaces(catalog, new Set(['your-name']));
    expect(visible).toHaveLength(19);
    expect(countUniquePrefectures(visible)).toBe(5);
    expect(getWorkLocationCounts(catalog).get('your-name')).toBe(19);
    expect(visible.some((place) => place.location.id === 'itomori' && place.location.category === 'fiction')).toBe(true);
    expect(visible.some((place) => place.location.id === 'maedaminami-station' && place.location.category === 'prototype')).toBe(true);
    const withConan = getVisiblePlaces(catalog, new Set(['conan', 'your-name']));
    expect(withConan).toHaveLength(58);
    const shared = withConan
      .filter((place) => new Set(place.appearances.map((scene) => scene.workId)).size > 1)
      .map((place) => place.location.id);
    expect(shared).toEqual(['nagoya-station']);
    expect(getPlaceView(catalog, 'nagoya-station', new Set(['conan', 'your-name']))?.appearances.map((scene) => scene.workId)).toEqual([
      'conan',
      'your-name',
    ]);
  });

  it('merges all three works into 100 pins across 27 prefectures and shares four places', () => {
    const visible = getVisiblePlaces(catalog, new Set(['dragon-raja', 'conan', 'your-name']));
    expect(visible).toHaveLength(100);
    expect(countUniquePrefectures(visible)).toBe(27);
    const shared = visible
      .filter((place) => new Set(place.appearances.map((scene) => scene.workId)).size > 1)
      .map((place) => place.location.id)
      .sort();
    expect(shared).toEqual(['nagoya-station', 'shibuya', 'skytree', 'tokyotower']);
  });

  it('merges both works into 82 pins across 25 prefectures and shares exactly three places', () => {
    const visible = getVisiblePlaces(catalog, new Set(['dragon-raja', 'conan']));
    expect(visible).toHaveLength(82);
    expect(countUniquePrefectures(visible)).toBe(25);
    const shared = visible
      .filter((place) => new Set(place.appearances.map((scene) => scene.workId)).size > 1)
      .map((place) => place.location.id)
      .sort();
    expect(shared).toEqual(['shibuya', 'skytree', 'tokyotower']);
    const tower = getPlaceView(catalog, 'tokyotower', new Set(['dragon-raja', 'conan']));
    expect(tower?.appearances.map((scene) => scene.workId)).toEqual(['dragon-raja', 'conan']);
    expect(tower?.appearances[0].realityCheck).toContain('100 米');
    expect(tower?.appearances[1].realityCheck).toContain('东都塔');
    expect(tower?.appearances[1].realityCheck).not.toContain('100 米');
  });

  it('indexes a known shared scene without losing its chapters or quote', () => {
    const place = getPlaceView(catalog, 'baishinji', new Set(['dragon-raja']));
    expect(place?.location.jpName).toBe('梅津寺駅');
    expect(place?.appearances[0].quote?.text).toContain('Sakura');
    expect(place?.appearances[0].chapters.length).toBeGreaterThan(1);
  });

  it('keeps the four map categories in sync with the total place count', () => {
    const counts = { real: 0, prototype: 0, fiction: 0, gone: 0 };
    for (const location of catalog.locations) counts[location.category] += 1;
    expect(counts).toEqual({ real: 76, prototype: 12, fiction: 10, gone: 2 });
    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(100);
  });

  it('gives every location its own AI illustration and a non-photo disclosure', () => {
    expect(DATASET.locations).toHaveLength(100);
    expect(new Set(DATASET.locations.map((location) => location.image?.src)).size).toBe(100);
    for (const location of DATASET.locations) {
      expect(location.image?.src).toBe(`./images/places/${location.id}.webp`);
      expect(location.image?.kind).toBe('illustration');
      expect(location.image?.alt).toContain('AI 生成');
      expect(location.image?.alt).toContain('非实景照片');
      expect(location.image?.credit).toContain('非实景照片');
      expect(location.image?.license).toBe('gpt-image-2.6-flare');
    }
  });

  it('only offers external map links for real-world or real-world-adjacent places', () => {
    const station = catalog.locationMap.get('baishinji')!;
    const redWell = catalog.locationMap.get('redwell')!;
    expect(getExternalMap(station)?.url).toContain('google.com/maps');
    expect(getExternalMap(station)?.url).toContain(encodeURIComponent('梅津寺駅'));
    expect(getExternalMap(redWell)).toBeNull();
    expect(formatCoordinates(station)).toBe('33.8750° N · 132.7075° E');
  });

  it('places every scene in the selected-work filter and no place is orphaned', () => {
    const withScenes = new Set(catalog.appearances.map((scene) => scene.locationId));
    expect(withScenes.size).toBe(catalog.locations.length);
    expect(catalog.locations.every((location) => withScenes.has(location.id))).toBe(true);
  });

  it('rejects duplicate location ids and dangling references', () => {
    expect(() =>
      buildCatalog({ ...fixture, locations: [...fixture.locations, loc('shared', 35, 139)] }),
    ).toThrow(/地点 id 重复/);
    expect(() =>
      buildCatalog({ ...fixture, appearances: [...fixture.appearances, appearance('missing', 'alpha', 'x')] }),
    ).toThrow(/不存在的地点/);
    expect(() =>
      buildCatalog({ ...fixture, appearances: [...fixture.appearances, appearance('shared', 'missing', 'x')] }),
    ).toThrow(/不存在的作品/);
  });
});
