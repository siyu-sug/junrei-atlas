import { describe, expect, it } from 'vitest';
import type { Location, RegionId } from '../data/types';
import type { Catalog } from './catalog';
import {
  buildGoogleMapsUrl,
  buildJourneyDays,
  chunkRouteStops,
  countMarks,
  distanceKm,
  formatDistance,
  parseStoredMarks,
  type PlaceMarks,
} from './journey';

function location(id: string, lat: number, lng: number, region: RegionId = 'kanto', name = id): Location {
  return {
    id,
    name,
    prefecture: '测试县',
    locality: '测试市',
    region,
    lat,
    lng,
    category: 'real',
    precision: 'exact',
    focusZoom: 10,
    access: '',
    tip: '',
  };
}

const a = location('a', 35.7, 139.7);
const b = location('b', 35.69, 139.75);
const c = location('c', 35.68, 139.6);
const d = location('d', 34.7, 135.5, 'kansai');
const places = [c, b, d, a];
const syntheticCatalog = {
  works: [],
  locations: places,
  appearances: [],
  workMap: new Map(),
  locationMap: new Map(places.map((entry) => [entry.id, entry])),
  scenesByLocation: new Map(),
  scenesByWork: new Map(),
} as Catalog;

describe('personal marks and distances', () => {
  it('parses only valid stored marks and survives corrupt data', () => {
    expect(parseStoredMarks('{"a":"want","b":"visited","bad":"gone"}', new Set(['a', 'b']))).toEqual({
      a: 'want',
      b: 'visited',
    });
    expect(parseStoredMarks('{"ghost":"want"}', new Set(['a']))).toEqual({});
    expect(parseStoredMarks('{broken', new Set(['a']))).toEqual({});
    expect(parseStoredMarks(null)).toEqual({});
    expect(countMarks({ a: 'want', b: 'visited', c: 'want' })).toEqual({ want: 2, visited: 1, total: 3 });
  });

  it('computes haversine distances and readable units', () => {
    const tokyo = { lat: 35.6586, lng: 139.7454 };
    const osaka = { lat: 34.6873, lng: 135.5262 };
    const km = distanceKm(tokyo, osaka);
    expect(km).toBeGreaterThan(390);
    expect(km).toBeLessThan(410);
    expect(formatDistance(0.42)).toBe('420 m');
    expect(formatDistance(3.24)).toBe('3.2 km');
    expect(formatDistance(42.6)).toBe('43 km');
  });
});

describe('pilgrimage route generation', () => {
  const marks: PlaceMarks = { a: 'want', b: 'want', c: 'visited', d: 'want' };

  it('orders same-region stops by nearest neighbour and respects scopes', () => {
    const oneDay = buildJourneyDays(syntheticCatalog, marks, 'want', 1);
    expect(oneDay).toHaveLength(1);
    expect(oneDay[0].stops.map((stop) => stop.location.id)).toEqual(['a', 'b', 'd']);
    expect(oneDay[0].stops.map((stop) => stop.mark)).toEqual(['want', 'want', 'want']);
    expect(buildJourneyDays(syntheticCatalog, marks, 'visited', 1)[0].stops.map((stop) => stop.location.id)).toEqual(['c']);
    expect(buildJourneyDays(syntheticCatalog, marks, 'all', 1)[0].stops).toHaveLength(4);
  });

  it('splits a two-day route into a northern first half and southern second half', () => {
    const twoDays = buildJourneyDays(syntheticCatalog, marks, 'all', 2);
    expect(twoDays.map((day) => day.day)).toEqual([1, 2]);
    expect(twoDays.map((day) => day.stops.map((stop) => stop.location.id))).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
    expect(twoDays[1].stops[1].distanceFromPreviousKm).toBeGreaterThan(300);
    expect(buildJourneyDays(syntheticCatalog, {}, 'want', 1)).toEqual([]);
  });

  it('builds a Google Maps URL without an API key and chunks long days', () => {
    const stops = buildJourneyDays(syntheticCatalog, marks, 'all', 1)[0].stops;
    expect(buildGoogleMapsUrl([])).toBeNull();
    expect(buildGoogleMapsUrl([stops[0]])).toContain('/maps/search/');
    const directions = new URL(buildGoogleMapsUrl(stops)!);
    expect(directions.searchParams.get('origin')).toBe('35.7,139.7');
    expect(directions.searchParams.get('destination')).toBe('34.7,135.5');
    expect(directions.searchParams.get('waypoints')).toBe('35.69,139.75|35.68,139.6');
    const twoStops = new URL(buildGoogleMapsUrl(stops.slice(0, 2))!);
    expect(twoStops.searchParams.get('waypoints')).toBeNull();
    expect(chunkRouteStops(stops, 2).map((chunk) => chunk.length)).toEqual([2, 2]);
  });
});
