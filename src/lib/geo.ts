import { geoArea, geoCentroid } from 'd3-geo';
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import { feature as topojsonFeature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';

type PrefProps = { code: string; name: string };
export type PrefectureFeature = Feature<MultiPolygon, PrefProps>;
export type PrefectureCollection = FeatureCollection<MultiPolygon, PrefProps>;

export interface JapanGeo {
  /** 47 个都道府县的完整数据（含冲绳与离岛） */
  all: PrefectureCollection;
  /** 本州、北海道、四国、九州与近海岛屿；去除冲绳与太远的离岛，避免把主图缩得太小 */
  mainland: PrefectureCollection;
  /** 只含冲绳县，用于附图中的小地图 */
  okinawa: PrefectureCollection;
}

export interface MunicipalityProperties {
  code: string;
  name: string;
  prefCode: string;
  prefName: string;
}

export type MunicipalityFeature = Feature<Polygon | MultiPolygon, MunicipalityProperties>;
export type MunicipalityCollection = FeatureCollection<Polygon | MultiPolygon, MunicipalityProperties>;

/** 初始视图覆盖的地理范围；比主图最终包含的陆地略宽，留出海面与标记空间。 */
export const MAIN_MAP_BOUNDS = {
  west: 128.2,
  south: 30.75,
  east: 146.25,
  north: 45.95,
};

/** 地图标注统一使用中文简称，方便中文读者快速定位。 */
const PREFECTURE_ZH: Record<string, string> = {
  '01': '北海道', '02': '青森', '03': '岩手', '04': '宫城', '05': '秋田', '06': '山形',
  '07': '福岛', '08': '茨城', '09': '栃木', '10': '群马', '11': '埼玉', '12': '千叶',
  '13': '东京', '14': '神奈川', '15': '新潟', '16': '富山', '17': '石川', '18': '福井',
  '19': '山梨', '20': '长野', '21': '岐阜', '22': '静冈', '23': '爱知', '24': '三重',
  '25': '滋贺', '26': '京都', '27': '大阪', '28': '兵库', '29': '奈良', '30': '和歌山',
  '31': '鸟取', '32': '岛根', '33': '冈山', '34': '广岛', '35': '山口', '36': '德岛',
  '37': '香川', '38': '爱媛', '39': '高知', '40': '福冈', '41': '佐贺', '42': '长崎',
  '43': '熊本', '44': '大分', '45': '宫崎', '46': '鹿儿岛', '47': '冲绳',
};

const MAINLAND_BOX = { west: 128.2, south: 30.75, east: 146.25, north: 45.95 };

let cache: Promise<JapanGeo> | null = null;
let municipalityCache: Promise<MunicipalityCollection> | null = null;

function positionInBox(position: Position, box: typeof MAINLAND_BOX): boolean {
  const [lng, lat] = position;
  return lng >= box.west && lng <= box.east && lat >= box.south && lat <= box.north;
}

function polygonInBox(polygon: Position[][], box: typeof MAINLAND_BOX): boolean {
  // 使用外环的任意顶点落入主图范围来判断。为了不切掉跨边界的本州 / 北海道，
  // 只要多边形有顶点在范围内即保留；完整位于范围外的远洋离岛才会被剔除。
  return polygon[0]?.some((position) => positionInBox(position, box)) ?? false;
}

function trimmedMainland(all: PrefectureCollection): PrefectureCollection {
  const features: PrefectureFeature[] = [];
  for (const feature of all.features) {
    if (feature.properties.code === '47') continue;
    const polygons = feature.geometry.coordinates.filter((polygon) => polygonInBox(polygon, MAINLAND_BOX));
    if (polygons.length === 0) continue;
    features.push({
      ...feature,
      geometry: { type: 'MultiPolygon', coordinates: polygons },
    });
  }
  return { type: 'FeatureCollection', features };
}

/**
 * d3-geo 按球面判断多边形内外：外环顺时针才是「小区域」。
 * 公共 GeoJSON 常按 RFC 7946 使用逆时针外环，直接交给 d3 会把整块陆地画成
 * 「除日本以外的世界」。这里逐一校正绕向，同时保留内环 / 孔洞。
 */
function rewindForD3(collection: PrefectureCollection): PrefectureCollection {
  return {
    type: 'FeatureCollection',
    features: collection.features.map((feature) => ({
      ...feature,
      geometry: {
        type: 'MultiPolygon',
        coordinates: feature.geometry.coordinates.map((rings) => {
          const polygon: Polygon = { type: 'Polygon', coordinates: rings };
          if (geoArea(polygon) <= Math.PI * 2) return rings;
          return rings.map((ring) => [...ring].reverse());
        }),
      },
    })),
  };
}

function prepare(raw: PrefectureCollection): JapanGeo {
  const rewound = rewindForD3(raw);
  const okinawa: PrefectureCollection = {
    type: 'FeatureCollection',
    features: rewound.features.filter((feature) => feature.properties.code === '47'),
  };
  return { all: rewound, mainland: trimmedMainland(rewound), okinawa };
}

export function loadJapanGeo(): Promise<JapanGeo> {
  if (cache) return cache;
  cache = fetch(`${import.meta.env.BASE_URL}japan-prefectures.geojson`)
    .then(async (response) => {
      if (!response.ok) throw new Error(`地图边界文件加载失败（HTTP ${response.status}）`);
      const raw = (await response.json()) as PrefectureCollection;
      return prepare(raw);
    })
    .catch((error) => {
      cache = null;
      throw error;
    });
  return cache;
}

/**
 * 高倍率时叠加的市区町村界。数据以 TopoJSON 存放（约 1.7MB），仅在用户放大到
 * 城市尺度后才请求；转换后的 Feature 只保留 code / name / prefCode / prefName。
 */
export function loadJapanMunicipalities(): Promise<MunicipalityCollection> {
  if (municipalityCache) return municipalityCache;
  const request = fetch(`${import.meta.env.BASE_URL}japan-municipalities.topojson`)
    .then(async (response) => {
      if (!response.ok) throw new Error(`市区町村边界文件加载失败（HTTP ${response.status}）`);
      const topology = (await response.json()) as Topology<{
        municipalities: GeometryCollection<Record<string, unknown>>;
      }>;
      const collection = topojsonFeature(topology, topology.objects.municipalities) as unknown as FeatureCollection<
        Polygon | MultiPolygon,
        Record<string, unknown>
      >;
      const features: MunicipalityFeature[] = [];
      for (const item of collection.features) {
        if (item.geometry?.type !== 'Polygon' && item.geometry?.type !== 'MultiPolygon') continue;
        const properties = item.properties ?? {};
        features.push({
          type: 'Feature',
          id: String(properties.lg_code ?? ''),
          properties: {
            code: String(properties.lg_code ?? ''),
            name: String(properties.name_ja ?? ''),
            prefCode: String(properties.pref_code ?? ''),
            prefName: String(properties.pref_ja ?? ''),
          },
          geometry: item.geometry,
        });
      }
      if (features.length === 0) throw new Error('市区町村边界文件里没有可用的边界');
      return { type: 'FeatureCollection' as const, features };
    })
    .catch((error) => {
      municipalityCache = null;
      throw error;
    });
  municipalityCache = request;
  return request;
}

export interface PrefectureLabel {
  code: string;
  name: string;
  lng: number;
  lat: number;
}

/**
 * 为每个都道府县取「最大岛块」的几何中心，避免东京都、鹿儿岛县等因为远洋离岛而把标签放到海上。
 */
export function getPrefectureLabels(collection: PrefectureCollection): PrefectureLabel[] {
  return collection.features
    .map((feature) => {
      const polygons = feature.geometry.coordinates;
      let largest: Polygon | null = null;
      let largestArea = -1;
      for (const coordinates of polygons) {
        const polygon: Polygon = { type: 'Polygon', coordinates };
        const area = geoArea(polygon);
        if (area > largestArea) {
          largestArea = area;
          largest = polygon;
        }
      }
      if (!largest) return null;
      const centroid = geoCentroid(largest);
      const code = feature.properties.code;
      return {
        code,
        name: PREFECTURE_ZH[code] ?? feature.properties.name.replace(/[都府県]$/u, ''),
        lng: centroid[0],
        lat: centroid[1],
      };
    })
    .filter((label): label is PrefectureLabel => label !== null);
}
