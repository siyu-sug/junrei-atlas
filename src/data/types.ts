export type PlaceCategory = 'real' | 'prototype' | 'fiction' | 'gone';

export type MapPrecision = 'exact' | 'area' | 'schematic';

export type RegionId =
  | 'hokkaido'
  | 'tohoku'
  | 'kanto'
  | 'chubu'
  | 'kansai'
  | 'chugoku'
  | 'shikoku'
  | 'kyushu';

export interface Work {
  id: string;
  /** 中文常用名，例如「龙族」 */
  title: string;
  originalTitle?: string;
  /** 当前收录的篇章 */
  subtitle: string;
  creator: string;
  period: string;
  /** 这部作品在筛选器与地图标记中使用的强调色 */
  color: string;
  tint: string;
  /** 筛选器里的单字印记 */
  mark: string;
  descriptor: string;
}

/** 预留图片位。src 为空时不渲染图片，而是展示设计好的占位画面。 */
export interface ImageAsset {
  src: string;
  alt: string;
  credit?: string;
  license?: string;
  sourceUrl?: string;
  /** illustration = AI 场景插画（不是实景照片）；省略时沿用普通图片署名。 */
  kind?: 'photo' | 'illustration';
}

export interface Quote {
  text: string;
  speaker?: string;
  source: string;
}

export interface Location {
  id: string;
  name: string;
  jpName?: string;
  prefecture: string;
  prefectureCode?: string;
  locality: string;
  region: RegionId;
  lat: number;
  lng: number;
  category: PlaceCategory;
  precision: MapPrecision;
  /** 在地图上点开该地点时建议使用的缩放级别（1 = 全日本） */
  focusZoom: number;
  access: string;
  tip: string;
  /** 对近似坐标、虚构位置或已消失地点的补充说明 */
  coordinateNote?: string;
  /** 真实地点在外部地图里检索的关键词 */
  mapsQuery?: string;
  /** 现实地点的图片位；可放实景照片，也留给未来的多作品共用 */
  image?: ImageAsset | null;
}

/** 一个作品在某个地点发生的故事。地点本身单独存储，因此天然支持多作品共享坐标。 */
export interface Appearance {
  locationId: string;
  workId: string;
  sceneTitle: string;
  synopsis: string;
  chapters: string[];
  characters?: string[];
  quote?: Quote;
  /** 这部作品里的情节与现实的差别（时间线、地理位置、名称等） */
  realityCheck?: string;
  /** 作品专属的场景图位（与 location.image 的现实图位相互独立） */
  image?: ImageAsset | null;
}

export interface ResolvedAppearance extends Appearance {
  id: string;
  work: Work;
  location: Location;
}

export interface PlaceView {
  location: Location;
  /** 当前筛选条件下该地点出现的作品场景，按作品顺序排列 */
  appearances: ResolvedAppearance[];
  /** 未经过作品筛选时，这个地点关联的全部场景 */
  allAppearances: ResolvedAppearance[];
}

export const REGIONS: Record<RegionId, { name: string; english: string }> = {
  hokkaido: { name: '北海道', english: 'HOKKAIDO' },
  tohoku: { name: '东北', english: 'TOHOKU' },
  kanto: { name: '关东', english: 'KANTO' },
  chubu: { name: '中部', english: 'CHUBU' },
  kansai: { name: '近畿', english: 'KANSAI' },
  chugoku: { name: '中国', english: 'CHUGOKU' },
  shikoku: { name: '四国', english: 'SHIKOKU' },
  kyushu: { name: '九州', english: 'KYUSHU' },
};

export const PLACE_CATEGORIES: Record<
  PlaceCategory,
  { name: string; short: string; description: string }
> = {
  real: {
    name: '实景可访',
    short: '实地',
    description: '现实存在、可以前往的地方，图钉落在真实位置。',
  },
  prototype: {
    name: '原型联想',
    short: '原型',
    description: '现实街区或地标是真的，书里的店、宅邸或事件发生地则是虚构的。',
  },
  fiction: {
    name: '虚构设定',
    short: '虚构',
    description: '书中地点在现实里没有对应地址，图钉只按文字描述放在示意位置。',
  },
  gone: {
    name: '已不复在',
    short: '消失',
    description: '现实里曾经存在，或书中写到时的模样已经消失；地图标记的是原址或相关地点。',
  },
};

export const PRECISION_LABELS: Record<MapPrecision, string> = {
  exact: '精确定位',
  area: '片区定位',
  schematic: '示意定位',
};
